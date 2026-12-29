import type { Stay } from '../../db/stays';
import { HOUR_MS } from '../../lib/date';
import { dayMs, splitByDay } from '../../lib/localTime';
import { haversineM } from '../../lib/geo';
import { DEFAULT_STAY_PARAMS } from '../stays/stayParams';
import { continuesVisit, moveSegments } from './computeStats';
import type { MoveSegment } from './computeStats';

// 일·주·월 통계가 함께 쓰는 날짜별 집계

export const HISTORY_MIN_DAYS = 30; // 기록 초반엔 모든 것이 '처음'이고 '최고'라서 발견으로 치지 않는다
const NEW_SPOT_RADIUS_M = 300; // 이름 없는 장소는 위치로만 구분하므로 넉넉히 떨어져야 처음 간 곳이다
export const SLEEP_MS = 4 * HOUR_MS; // 현지 새벽 4시. 이 시각에 머문 곳을 그날 잔 곳으로 본다
export const HOME_MIN_TOTAL_NIGHTS = 20; // 전체 기간에 이만큼 잔 곳은 그 달에 하루만 들러도 지내는 곳이다

export interface DayFacts {
  date: string;
  msByLabel: Map<string, number>;
  recordedMs: number;
  distanceM: number;
  moveMs: number;
  moves: number;
  places: number;
}

interface Visit {
  label: string;
  startTs: string;
  startDate: string;
  nth: number; // 이 장소의 몇 번째 방문인지
  prevEndDate: string | null;
}

export interface DayHistory {
  stays: Stay[];
  segments: MoveSegment[];
  days: DayFacts[]; // 날짜 오름차순, 기록이 있는 날만
  visits: Visit[]; // 이름 있는 장소만
}

export interface TimeSpan {
  key: string | null; // null = 이동
  fromH: number;
  toH: number;
}

export interface SleepCount {
  key: string;
  nights: number;
}

const isNear = (a: Stay, b: Stay, radiusM: number) =>
  haversineM(a.lat, a.lng, b.lat, b.lng) <= radiusM;

// 이름이 있으면 이름으로, 없으면 거리로 같은 장소를 가려 센다
export function countPlaces(stays: Stay[]): number {
  const seen: Stay[] = [];
  for (const s of stays) {
    const known = seen.some((p) =>
      s.label !== null || p.label !== null
        ? p.label === s.label
        : isNear(p, s, DEFAULT_STAY_PARAMS.radiusM),
    );
    if (!known) seen.push(s);
  }
  return seen.length;
}

/** 하루를 과거와 견주는 데 필요한 집계. 날짜를 넘길 때마다 다시 만들지 않도록 분리했다. stays는 시작 시각 순 */
export function buildDayHistory(stays: Stay[]): DayHistory {
  const byDate = new Map<string, { facts: DayFacts; stays: Stay[] }>();
  for (const s of stays) {
    for (const { date: d, ms } of splitByDay(s.start_ts, s.end_ts)) {
      let day = byDate.get(d);
      if (!day) {
        const facts = {
          date: d,
          msByLabel: new Map<string, number>(),
          recordedMs: 0,
          distanceM: 0,
          moveMs: 0,
          moves: 0,
          places: 0,
        };
        day = { facts, stays: [] };
        byDate.set(d, day);
      }
      day.stays.push(s);
      day.facts.recordedMs += ms;
      if (s.label !== null) {
        const { msByLabel } = day.facts;
        msByLabel.set(s.label, (msByLabel.get(s.label) ?? 0) + ms);
      }
    }
  }

  const segments = moveSegments(stays);
  for (const seg of segments) {
    const facts = byDate.get(seg.startTs.slice(0, 10))?.facts;
    if (!facts) continue;
    facts.distanceM += seg.distanceM;
    facts.moveMs += seg.ms;
    facts.moves++;
  }
  for (const day of byDate.values()) day.facts.places = countPlaces(day.stays);

  const visits: Visit[] = [];
  const seen = new Map<string, { count: number; endDate: string }>();
  for (const [i, s] of stays.entries()) {
    if (s.label === null) continue;
    const before = seen.get(s.label);
    const endDate = s.end_ts.slice(0, 10);
    if (before && continuesVisit(stays[i - 1], s)) {
      before.endDate = endDate;
      continue;
    }
    const nth = (before?.count ?? 0) + 1;
    visits.push({
      label: s.label,
      startTs: s.start_ts,
      startDate: s.start_ts.slice(0, 10),
      nth,
      prevEndDate: before?.endDate ?? null,
    });
    seen.set(s.label, { count: nth, endDate });
  }

  return {
    stays,
    segments,
    days: [...byDate.values()]
      .map((d) => d.facts)
      .sort((a, b) => (a.date < b.date ? -1 : 1)),
    visits,
  };
}

/** 그날 처음 간 곳. 월 통계도 같은 규칙을 쓴다 */
export function findNewPlaces(
  history: DayHistory,
  date: string,
): { labels: string[]; unnamed: number } {
  const firstLabels = new Set(
    history.visits.filter((v) => v.startDate === date && v.nth === 1).map((v) => v.label),
  );
  const labels: string[] = [];
  let unnamed = 0;
  for (const [i, s] of history.stays.entries()) {
    if (s.start_ts.slice(0, 10) !== date) continue;
    if (s.label !== null && !firstLabels.delete(s.label)) continue;
    // 이름을 나중에 붙인 곳은 이름이 처음이어도 전에 간 적이 있을 수 있다
    const radiusM = s.label === null ? NEW_SPOT_RADIUS_M : DEFAULT_STAY_PARAMS.radiusM;
    if (history.stays.slice(0, i).some((p) => isNear(p, s, radiusM))) continue;
    if (s.label === null) unnamed++;
    else labels.push(s.label);
  }
  return { labels, unnamed };
}

/** 날짜 → 그날 새벽에 머문 체류 */
export function sleepStayByDate(stays: Stay[]): Map<string, Stay> {
  const map = new Map<string, Stay>();
  for (const s of stays) {
    for (const { date, fromMs, toMs } of splitByDay(s.start_ts, s.end_ts)) {
      const sleepAt = dayMs(date) + SLEEP_MS;
      if (fromMs <= sleepAt && sleepAt < toMs) map.set(date, s);
    }
  }
  return map;
}

export function countSleeps(keys: Iterable<string>): SleepCount[] {
  const counts = new Map<string, number>();
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
  return [...counts]
    .map(([key, nights]) => ({ key, nights }))
    .sort((a, b) => b.nights - a.nights);
}
