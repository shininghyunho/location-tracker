import type { Stay } from '../../db/stays';
import { addDaysStr, dayStartTs, fmtDuration, toDate } from '../../lib/date';
import { haversineM } from '../../lib/geo';
import { DEFAULT_STAY_PARAMS } from '../stays/stayParams';
import { computeStats, continuesVisit, moveSegments, UNLABELED } from './computeStats';
import type { MoveSegment, PlaceStat } from './computeStats';
import { fmtMonthDay } from './yearSummary';
import type { TextPart } from './yearSummary';

const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

// 아래 기준값은 실데이터(2026-12-27)로 결과를 보고 정했다 — 실사용하며 조정할 설정값
const USUAL_WINDOW_DAYS = 90; // '평소'를 구하는 기간
const USUAL_MIN_DAYS = 5; // 간 날이 이보다 적으면 평소를 말하지 않는다
const USUAL_MIN_DIFF_MS = HOUR_MS;
const USUAL_MIN_RATIO = 0.3;
const USUAL_LIMIT = 3;
export const HISTORY_MIN_DAYS = 30; // 기록 초반엔 모든 것이 '처음'이고 '최고'라서 발견으로 치지 않는다
const COMEBACK_DAYS = 30;
const RECORD_DAYS = 30; // 이만큼 나오지 않던 큰 값이어야 기록으로 알린다
const NEW_SPOT_RADIUS_M = 300; // 이름 없는 장소는 위치로만 구분하므로 넉넉히 떨어져야 처음 간 곳이다
const FAR_M = 50_000;
const MANY_PLACES = 6;
const LONG_STAY_MS = 20 * HOUR_MS;
const SPARSE_MS = 12 * HOUR_MS;

const isMilestone = (n: number) => n === 10 || n === 30 || (n > 0 && n % 50 === 0);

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

export interface Discovery {
  kind: '처음' | '기록' | '횟수' | '오랜만';
  title: string;
  text: string;
}

export interface UsualDiff {
  key: string;
  ms: number;
  usualMs: number;
}

export interface DayTotals {
  distanceM: number;
  moveMs: number;
  moves: number;
  places: number;
}

export interface TimeSpan {
  key: string | null; // null = 이동
  fromH: number;
  toH: number;
}

export interface DayPlace extends PlaceStat {
  hours: number[]; // 시간대별 머문 ms (0시~23시)
}

export interface DayStatsResult {
  type: string;
  summary: TextPart[][];
  cutoff: string | null; // 오늘이면 마지막 기록 시각 'HH:MM', 지난 날은 null
  spans: TimeSpan[];
  places: DayPlace[]; // 오래 머문 순, 이름 없는 장소는 맨 아래
  discoveries: Discovery[];
  isWeekend: boolean;
  usual: UsualDiff[];
  totals: DayTotals;
  prevTotals: DayTotals | null; // 전날 기록이 없으면 null
}

const isWeekend = (date: string) => [0, 6].includes(toDate(date).getDay());

const daysBetween = (from: string, to: string) =>
  Math.round((toDate(to).getTime() - toDate(from).getTime()) / DAY_MS);

export function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

const isNear = (a: Stay, b: Stay, radiusM: number) =>
  haversineM(a.lat, a.lng, b.lat, b.lng) <= radiusM;

// 이름이 있으면 이름으로, 없으면 거리로 같은 장소를 가려 센다
function countPlaces(stays: Stay[]): number {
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
    for (let d = s.start_ts.slice(0, 10); dayStartTs(d) < s.end_ts; d = addDaysStr(d, 1)) {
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
      const start = Math.max(Date.parse(s.start_ts), Date.parse(dayStartTs(d)));
      const end = Math.min(Date.parse(s.end_ts), Date.parse(dayStartTs(addDaysStr(d, 1))));
      day.stays.push(s);
      day.facts.recordedMs += end - start;
      if (s.label !== null) {
        const { msByLabel } = day.facts;
        msByLabel.set(s.label, (msByLabel.get(s.label) ?? 0) + end - start);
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

const RECORDS: {
  name: string;
  min: number;
  value: (d: DayFacts) => number;
  format: (v: number) => string;
}[] = [
  {
    name: '이동 거리',
    min: 10_000,
    value: (d) => d.distanceM,
    format: (v) => `${(v / 1000).toFixed(1)}km`,
  },
  { name: '이동 횟수', min: 5, value: (d) => d.moves, format: (v) => `${v}회` },
  { name: '들른 곳', min: 5, value: (d) => d.places, format: (v) => `${v}곳` },
];

function findRecords(day: DayFacts, past: DayFacts[], today: string): Discovery[] {
  const year = day.date.slice(0, 4);
  const thisYear = past.filter((d) => d.date.startsWith(year));
  const found: Discovery[] = [];
  for (const { name, min, value, format } of RECORDS) {
    const v = value(day);
    if (v < min) continue;
    const last = past.findLast((d) => value(d) >= v);
    if (last && daysBetween(last.date, day.date) < RECORD_DAYS) continue;
    let text = '기록을 시작한 뒤 가장 많습니다.';
    if (last) {
      const lastYear = last.date.slice(0, 4);
      text =
        lastYear !== year && thisYear.length >= HISTORY_MIN_DAYS
          ? `${today.startsWith(year) ? '올해' : `${year}년`} 들어 가장 많습니다.`
          : `${lastYear !== year ? `${lastYear}년 ` : ''}${fmtMonthDay(last.date)} 이후 가장 많습니다.`;
    }
    found.push({ kind: '기록', title: `${name} ${format(v)}`, text });
  }
  return found;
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

function findNew(history: DayHistory, date: string): Discovery[] {
  const { labels, unnamed } = findNewPlaces(history, date);
  const found: Discovery[] = labels.map((title) => ({
    kind: '처음',
    title,
    text: '처음 방문한 곳입니다.',
  }));
  if (unnamed > 0) {
    found.push({
      kind: '처음',
      title: `이름 없는 장소 ${unnamed}곳`,
      text: '근처에도 머문 기록이 없던 곳입니다.',
    });
  }
  return found;
}

function findUsualDiffs(day: DayFacts, past: DayFacts[]): UsualDiff[] {
  // 평일과 주말은 머무는 시간이 원래 달라서 같은 쪽끼리만 견준다
  const base = past.filter(
    (d) =>
      daysBetween(d.date, day.date) <= USUAL_WINDOW_DAYS &&
      isWeekend(d.date) === isWeekend(day.date),
  );
  const diffs: UsualDiff[] = [];
  for (const [key, ms] of day.msByLabel) {
    const before = base.flatMap((d) => d.msByLabel.get(key) ?? []);
    if (before.length < USUAL_MIN_DAYS) continue;
    const usualMs = median(before);
    const diff = Math.abs(ms - usualMs);
    if (diff >= USUAL_MIN_DIFF_MS && diff >= usualMs * USUAL_MIN_RATIO) {
      diffs.push({ key, ms, usualMs });
    }
  }
  return diffs
    .sort((a, b) => Math.abs(b.ms - b.usualMs) - Math.abs(a.ms - a.usualMs))
    .slice(0, USUAL_LIMIT);
}

// 전날을 오늘과 같은 시각까지만 센다. untilTs를 걸친 이동은 끝나지 않은 것이라 뺀다
function totalsUntil(history: DayHistory, date: string, untilTs: string): DayTotals | null {
  const fromTs = dayStartTs(date);
  const stays = history.stays.filter((s) => s.end_ts > fromTs && s.start_ts < untilTs);
  if (stays.length === 0) return null;
  const segs = history.segments.filter(
    (m) => m.startTs.slice(0, 10) === date && Date.parse(m.startTs) + m.ms <= Date.parse(untilTs),
  );
  return {
    distanceM: segs.reduce((sum, m) => sum + m.distanceM, 0),
    moveMs: segs.reduce((sum, m) => sum + m.ms, 0),
    moves: segs.length,
    places: countPlaces(stays),
  };
}

function dayType(
  day: DayFacts,
  topMs: number,
  hasNew: boolean,
  hasUsualDiff: boolean,
  isToday: boolean,
): string {
  if (!isToday && day.recordedMs < SPARSE_MS && day.moves < 3) return '기록이 부족한 날';
  if (day.distanceM >= FAR_M) return '멀리 이동한 날';
  if (day.places >= MANY_PLACES) return '여러 곳을 들른 날';
  if (hasNew) return '새로운 곳에 간 날';
  if (topMs >= LONG_STAY_MS || (day.moves <= 1 && day.recordedMs >= LONG_STAY_MS)) {
    return '한곳에 오래 머문 날';
  }
  if (isToday) return '아직 진행 중인 하루';
  return hasUsualDiff ? '평소와 다르게 보낸 날' : '평소와 비슷한 날';
}

function summarize(day: DayFacts, top: PlaceStat | undefined): TextPart[][] {
  return [
    top
      ? [
          { text: '이름 붙인 곳 중 ' },
          { text: top.key, bold: true },
          { text: '에 가장 오래, ' },
          { text: fmtDuration(top.durationMs), bold: true },
          { text: ' 머물렀습니다.' },
        ]
      : [{ text: '이름을 붙인 장소에는 머물지 않았습니다.' }],
    day.moves > 0
      ? [
          { text: `${day.moves}번`, bold: true },
          { text: ' 이동했고, 이동 거리는 ' },
          { text: `${(day.distanceM / 1000).toFixed(1)}km`, bold: true },
          { text: '입니다.' },
        ]
      : [{ text: '다른 곳으로 이동하지 않았습니다.' }],
  ];
}

/** 그날의 체류 기록이 없으면 null */
export function computeDayStats(
  history: DayHistory,
  date: string,
  today: string,
): DayStatsResult | null {
  const idx = history.days.findIndex((d) => d.date === date);
  if (idx < 0) return null;
  const day = history.days[idx];
  const past = history.days.slice(0, idx);
  const isToday = date === today;

  const fromTs = dayStartTs(date);
  const toTs = dayStartTs(addDaysStr(date, 1));
  const fromMs = Date.parse(fromTs);
  const toMs = Date.parse(toTs);
  const stays = history.stays.filter((s) => s.end_ts > fromTs && s.start_ts < toTs);

  const { places: ranked, heatmap } = computeStats(stays, fromTs, toTs);
  const places = ranked
    .map((p) => ({
      ...p,
      hours: Array.from({ length: 24 }, (_, h) =>
        heatmap[p.key].reduce((sum, row) => sum + row[h], 0),
      ),
    }))
    .sort(
      (a, b) =>
        Number(a.key === UNLABELED) - Number(b.key === UNLABELED) || b.durationMs - a.durationMs,
    );
  const top = places.find((p) => p.key !== UNLABELED);

  const toHour = (ms: number) => (Math.min(toMs, Math.max(fromMs, ms)) - fromMs) / HOUR_MS;
  const spans: TimeSpan[] = [
    ...stays.map((s) => ({
      key: s.label ?? UNLABELED,
      fromH: toHour(Date.parse(s.start_ts)),
      toH: toHour(Date.parse(s.end_ts)),
    })),
    ...history.segments
      .map((m) => ({
        key: null,
        fromH: toHour(Date.parse(m.startTs)),
        toH: toHour(Date.parse(m.startTs) + m.ms),
      }))
      .filter((m) => m.toH > m.fromH),
  ].sort((a, b) => a.fromH - b.fromH);

  const visits = history.visits.filter((v) => v.startDate === date);
  const enoughPast = past.length >= HISTORY_MIN_DAYS;
  const fresh = enoughPast ? findNew(history, date) : [];
  const discoveries: Discovery[] = [
    ...fresh,
    ...(enoughPast ? findRecords(day, past, today) : []),
    ...visits
      .filter((v) => isMilestone(v.nth))
      .map((v) => ({ kind: '횟수' as const, title: v.label, text: `${v.nth}번째 방문입니다.` })),
    ...visits.flatMap((v) => {
      const gap = v.prevEndDate === null ? 0 : daysBetween(v.prevEndDate, date);
      if (gap < COMEBACK_DAYS) return [];
      return { kind: '오랜만' as const, title: v.label, text: `${gap}일 만에 다시 갔습니다.` };
    }),
  ];

  // 오늘은 아직 끝나지 않아 머문 시간이 평소보다 짧을 수밖에 없다
  const usual = isToday ? [] : findUsualDiffs(day, past);

  const prevDate = addDaysStr(date, -1);
  const lastTs = stays.reduce((max, s) => (s.end_ts > max ? s.end_ts : max), fromTs);
  const cutoff = isToday && lastTs < toTs ? lastTs.slice(11, 16) : null;
  const prevDay = history.days[idx - 1];
  let prevTotals: DayTotals | null = null;
  if (cutoff !== null) {
    prevTotals = totalsUntil(history, prevDate, `${prevDate}${lastTs.slice(10)}`);
  } else if (prevDay?.date === prevDate) {
    prevTotals = prevDay;
  }

  return {
    type: dayType(day, top?.durationMs ?? 0, fresh.length > 0, usual.length > 0, isToday),
    summary: summarize(day, top),
    cutoff,
    spans,
    places,
    discoveries,
    isWeekend: isWeekend(date),
    usual,
    totals: day,
    prevTotals,
  };
}
