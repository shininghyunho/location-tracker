import type { Stay } from '../../db/stays';
import { DEFAULT_STAY_PARAMS } from '../stays/stayParams';
import { haversineM } from '../../lib/geo';
import { addDaysStr, dayStartTs, HOUR_MS } from '../../lib/date';
import { t } from '../../i18n';

// 이름 없는 장소를 묶는 키. 화면에는 언어에 맞춰 placeName으로 바꿔 보여준다.
// 라벨이 실제로 이 문구와 같아도 한 묶음으로 보이는 것뿐이라 개인용 MVP에선 허용
export const UNLABELED = '이름 없는 장소';
export const placeName = (key: string) => (key === UNLABELED ? t.unnamedPlace : key);

// 3시간 초과 간격은 수집 공백(앱 꺼짐)으로 보고 이동에서 제외 — 실사용하며 조정할 설정값(설계 §3)
export const MOVE_MAX_GAP_MS = 3 * HOUR_MS;

// 같은 장소를 이보다 짧게 비운 것은 새 방문으로 세지 않는다. 넓은 장소 안에서 움직이면 떠난 적이
// 없어도 체류가 둘로 저장되는데, 실데이터(2026-12-27)에서 이런 조각의 간격이 대부분 10분 이내였고
// 10분 이내 간격 18건 중 400m 넘게 벗어난 경우는 없었다
export const REVISIT_MIN_GAP_MS = 10 * 60_000;

export interface PlaceStat {
  key: string;
  durationMs: number;
  visitCount: number;
}

export interface MoveStat {
  totalMs: number;
  distanceM: number; // 직선거리(하버사인) 합
  count: number;
}

export interface StatsResult {
  places: PlaceStat[]; // visitCount 내림차순, 같으면 durationMs 내림차순
  weekdayByPlace: Record<string, number[]>; // key → 요일별 ms (0=월 … 6=일)
  heatmap: Record<string, number[][]>; // key → [요일7][시간대24] ms
  move: MoveStat;
}

function weekdayIdx(dateStr: string): number {
  return (new Date(`${dateStr}T12:00:00`).getDay() + 6) % 7;
}

// 직전 체류에서 떠나지 않고 이어진 조각인지 — 시간은 합산하되 방문 횟수는 늘리지 않는다
export function continuesVisit(prev: Stay | undefined, next: Stay): boolean {
  if (!prev || prev.label !== next.label) return false;
  if (Date.parse(next.start_ts) - Date.parse(prev.end_ts) > REVISIT_MIN_GAP_MS) return false;
  // 이름이 없으면 서로 다른 장소일 수 있어 거리로 확인한다
  return (
    next.label !== null ||
    haversineM(prev.lat, prev.lng, next.lat, next.lng) <= DEFAULT_STAY_PARAMS.radiusM
  );
}

export interface MoveSegment {
  startTs: string;
  ms: number;
  distanceM: number;
}

// 이동 판정 규칙(간격·수집 공백·반경)은 주·월과 연 통계가 반드시 같아야 해서 한 곳에 둔다
export function moveSegments(stays: Stay[]): MoveSegment[] {
  const segs: MoveSegment[] = [];
  for (let i = 1; i < stays.length; i++) {
    const prev = stays[i - 1];
    const next = stays[i];
    const gap = Date.parse(next.start_ts) - Date.parse(prev.end_ts);
    if (gap <= 0 || gap > MOVE_MAX_GAP_MS) continue;
    const dist = haversineM(prev.lat, prev.lng, next.lat, next.lng);
    // 반경 안 재체류는 실제 이동이 아니다 — 거리 0인데 gap만 더해져 이동시간이 부풀던 것 방지
    if (dist <= DEFAULT_STAY_PARAMS.radiusM) continue;
    segs.push({ startTs: prev.end_ts, ms: gap, distanceM: dist });
  }
  return segs;
}

export function computeStats(stays: Stay[], fromTs: string, toTs: string): StatsResult {
  const acc = new Map<string, PlaceStat>();
  const weekdayByPlace: Record<string, number[]> = {};
  const heatmap: Record<string, number[][]> = {};

  for (const [i, s] of stays.entries()) {
    const key = s.label ?? UNLABELED;
    // 경계에 걸친 stay는 기간 안쪽만 합산 — 밤샘 체류 이중 집계 방지(설계 §3 클리핑)
    const start = s.start_ts > fromTs ? s.start_ts : fromTs;
    const end = s.end_ts < toTs ? s.end_ts : toTs;

    const stat = acc.get(key) ?? { key, durationMs: 0, visitCount: 0 };
    if (!continuesVisit(stays[i - 1], s)) stat.visitCount++;
    stat.durationMs += Date.parse(end) - Date.parse(start);
    acc.set(key, stat);

    const wd = (weekdayByPlace[key] ??= Array(7).fill(0));
    const hm = (heatmap[key] ??= Array.from({ length: 7 }, () => Array(24).fill(0)));

    // 자정 경계로 쪼개 요일·시간대 칸에 누적(설계 §3)
    let date = start.slice(0, 10);
    let curMs = Date.parse(start);
    const endMs = Date.parse(end);
    while (curMs < endMs) {
      const dayStartMs = Date.parse(dayStartTs(date));
      const nextDayMs = Date.parse(dayStartTs(addDaysStr(date, 1)));
      const segEnd = Math.min(endMs, nextDayMs);
      const w = weekdayIdx(date);
      wd[w] += segEnd - curMs;
      for (let h = Math.floor((curMs - dayStartMs) / HOUR_MS); h < 24; h++) {
        const hStart = dayStartMs + h * HOUR_MS;
        if (hStart >= segEnd) break;
        hm[w][h] += Math.min(segEnd, hStart + HOUR_MS) - Math.max(curMs, hStart);
      }
      date = addDaysStr(date, 1);
      curMs = segEnd;
    }
  }

  const move: MoveStat = { totalMs: 0, distanceM: 0, count: 0 };
  for (const seg of moveSegments(stays)) {
    move.totalMs += seg.ms;
    move.distanceM += seg.distanceM;
    move.count++;
  }

  return {
    // 이름 없는 장소는 여러 장소의 합산이라 순위가 과장됨 — 항상 맨 아래 고정
    places: [...acc.values()].sort(
      (a, b) =>
        Number(a.key === UNLABELED) - Number(b.key === UNLABELED) ||
        b.visitCount - a.visitCount ||
        b.durationMs - a.durationMs,
    ),
    weekdayByPlace,
    heatmap,
    move,
  };
}
