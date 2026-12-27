import type { Stay } from '../../db/stays';
import { addDaysStr, dayStartTs, toDate } from '../../lib/date';
import { computeStats, moveSegments, UNLABELED } from './computeStats';
import type { PlaceStat } from './computeStats';

// 아래 기준값은 실데이터(2026-12-27)로 결과를 보고 정했다 — 실사용하며 조정할 설정값
export const TOP_PLACE_COUNT = 10;
const LIST_LIMIT = 5;
const REGULAR_MIN_VISITS = 10; // 이만큼은 가야 '자주 간 곳'
const RISING_RATIO = 3; // 하반기 방문이 상반기의 몇 배 이상이면 '새로 자주 가는 곳'인지
const GONE_DAYS = 90; // 이보다 오래 안 갔으면 '발길이 끊긴 곳'
const MIN_COMPARE_DAYS = 30; // 기록이 이보다 적은 기간은 비교 대상으로 쓰지 않는다
const SPARSE_MISSING_DAYS = 10; // 한 달에 이만큼 이상 비면 거리가 실제보다 적다고 알린다
const COMPARE_PLACE_COUNT = 4;

const DAY_MS = 86_400_000;

export interface RisingPlace {
  key: string;
  firstHalf: number;
  secondHalf: number;
}

export interface GonePlace {
  key: string;
  lastDate: string;
  daysAgo: number; // 기준일(올해는 오늘, 지난 연도는 12월 31일)까지의 일수
  visitCount: number;
}

export interface PlaceCompare {
  name: string;
  labelCount: number; // 합쳐진 장소 수 — 헬스장, 헬스장(강남역)이면 2
  prev: number;
  cur: number;
}

export interface YearCompare {
  prevDays: number;
  curDays: number;
  distancePerDayM: { prev: number; cur: number };
  movesPerDay: { prev: number; cur: number };
  places: PlaceCompare[];
}

export interface YearStatsResult {
  refDate: string;
  topPlaces: PlaceStat[];
  unlabeledVisits: number;
  halvesReady: boolean; // 상·하반기 모두 비교할 만큼 기록이 있는지
  halfTop: { first: string; second: string } | null; // 반기별 가장 오래 머문 곳
  rising: RisingPlace[];
  gone: GonePlace[];
  monthlyM: number[]; // 월별 직선 이동 거리(m), 0=1월
  prevMonthlyM: number[] | null; // 작년 기록이 없으면 null
  sparseMonths: { month: number; days: number }[];
  compare: YearCompare | null;
}

function overlapping(stays: Stay[], fromTs: string, toTs: string): Stay[] {
  return stays.filter((s) => s.end_ts > fromTs && s.start_ts < toTs);
}

function recordedDays(stays: Stay[], fromTs: string, toTs: string): Set<string> {
  const days = new Set<string>();
  for (const s of stays) {
    const start = s.start_ts > fromTs ? s.start_ts : fromTs;
    const end = s.end_ts < toTs ? s.end_ts : toTs;
    // 자정에 끝난 체류는 다음 날을 기록한 날로 세지 않는다
    for (let d = start.slice(0, 10); dayStartTs(d) < end; d = addDaysStr(d, 1)) days.add(d);
  }
  return days;
}

function monthlyDistance(stays: Stay[]): number[] {
  const months = Array<number>(12).fill(0);
  for (const seg of moveSegments(stays)) {
    months[Number(seg.startTs.slice(5, 7)) - 1] += seg.distanceM;
  }
  return months;
}

function longestLabeled(places: PlaceStat[]): string | null {
  const labeled = places.filter((p) => p.key !== UNLABELED);
  if (labeled.length === 0) return null;
  return labeled.reduce((a, b) => (b.durationMs > a.durationMs ? b : a)).key;
}

// '헬스장(강남역)'처럼 괄호로 지점을 구분한 이름은 앞부분이 같으면 같은 종류로 본다
function groupName(label: string): string {
  return label.split('(')[0].trim() || label;
}

function comparePlaces(prev: PlaceStat[], cur: PlaceStat[]): PlaceCompare[] {
  const groups = new Map<string, { labels: Set<string>; prev: number; cur: number }>();
  const add = (places: PlaceStat[], side: 'prev' | 'cur') => {
    for (const p of places) {
      if (p.key === UNLABELED) continue;
      const name = groupName(p.key);
      const g = groups.get(name) ?? { labels: new Set<string>(), prev: 0, cur: 0 };
      g.labels.add(p.key);
      g[side] += p.visitCount;
      groups.set(name, g);
    }
  };
  add(prev, 'prev');
  add(cur, 'cur');
  return [...groups.entries()]
    .map(([name, g]) => ({ name, labelCount: g.labels.size, prev: g.prev, cur: g.cur }))
    .filter((p) => p.prev !== p.cur)
    .sort((a, b) => Math.abs(b.cur - b.prev) - Math.abs(a.cur - a.prev))
    .slice(0, COMPARE_PLACE_COUNT);
}

// 작년의 같은 날짜까지만 비교한다. 2월 29일은 작년에 없을 수 있어 3월 1일로 넘긴다
function sameDayPrevYear(dateStr: string): string {
  const md = dateStr.slice(5) === '02-29' ? '03-01' : dateStr.slice(5);
  return `${Number(dateStr.slice(0, 4)) - 1}-${md}`;
}

/**
 * stays는 해당 연도, prevStays는 직전 연도의 체류(시작 시각 순).
 * 올해를 볼 때 작년과의 비교는 두 해 모두 1월 1일부터 today까지로 맞춘다.
 */
export function computeYearStats(
  stays: Stay[],
  prevStays: Stay[],
  year: number,
  today: string,
): YearStatsResult {
  const fromTs = dayStartTs(`${year}-01-01`);
  const midTs = dayStartTs(`${year}-07-01`);
  const toTs = dayStartTs(`${year + 1}-01-01`);
  const isCurrent = today.slice(0, 4) === String(year);
  const refDate = isCurrent ? today : `${year}-12-31`;

  const total = computeStats(stays, fromTs, toTs);
  const labeled = total.places.filter((p) => p.key !== UNLABELED);
  const days = recordedDays(stays, fromTs, toTs);

  const firstStays = overlapping(stays, fromTs, midTs);
  const secondStays = overlapping(stays, midTs, toTs);
  const first = computeStats(firstStays, fromTs, midTs).places;
  const second = computeStats(secondStays, midTs, toTs).places;
  const halvesReady =
    recordedDays(firstStays, fromTs, midTs).size >= MIN_COMPARE_DAYS &&
    recordedDays(secondStays, midTs, toTs).size >= MIN_COMPARE_DAYS;
  const firstTop = longestLabeled(first);
  const secondTop = longestLabeled(second);

  const lastDate = new Map<string, string>();
  for (const s of stays) if (s.label !== null) lastDate.set(s.label, s.start_ts.slice(0, 10));
  const daysAgo = (key: string) =>
    Math.round((toDate(refDate).getTime() - toDate(lastDate.get(key)!).getTime()) / DAY_MS);

  const firstVisits = new Map(first.map((p) => [p.key, p.visitCount]));
  const rising = halvesReady
    ? second
        .filter((p) => p.key !== UNLABELED)
        .map((p) => ({
          key: p.key,
          firstHalf: firstVisits.get(p.key) ?? 0,
          secondHalf: p.visitCount,
        }))
        .filter(
          (p) =>
            p.secondHalf >= REGULAR_MIN_VISITS &&
            p.secondHalf >= p.firstHalf * RISING_RATIO &&
            daysAgo(p.key) <= GONE_DAYS, // 늘었다가 이미 끊긴 곳은 gone에만 나온다
        )
        .slice(0, LIST_LIMIT)
    : [];

  const gone = labeled
    .filter((p) => p.visitCount >= REGULAR_MIN_VISITS && daysAgo(p.key) > GONE_DAYS)
    .slice(0, LIST_LIMIT)
    .map((p) => ({
      key: p.key,
      lastDate: lastDate.get(p.key)!,
      daysAgo: daysAgo(p.key),
      visitCount: p.visitCount,
    }));

  const sparseMonths: YearStatsResult['sparseMonths'] = [];
  for (let month = 1; month <= Number(refDate.slice(5, 7)); month++) {
    const prefix = `${year}-${String(month).padStart(2, '0')}`;
    const lastDay =
      refDate.slice(0, 7) === prefix
        ? Number(refDate.slice(8))
        : new Date(year, month, 0).getDate();
    const count = [...days].filter((d) => d.startsWith(prefix)).length;
    if (count > 0 && lastDay - count >= SPARSE_MISSING_DAYS) sparseMonths.push({ month, days: count });
  }

  const prevFromTs = dayStartTs(`${year - 1}-01-01`);
  const prevToTs = isCurrent ? dayStartTs(sameDayPrevYear(addDaysStr(today, 1))) : fromTs;
  const prevSame = overlapping(prevStays, prevFromTs, prevToTs);
  const prevDays = recordedDays(prevSame, prevFromTs, prevToTs).size;
  let compare: YearCompare | null = null;
  if (prevDays >= MIN_COMPARE_DAYS && days.size >= MIN_COMPARE_DAYS) {
    const prevTotal = computeStats(prevSame, prevFromTs, prevToTs);
    // 기록한 날 수가 해마다 달라 합계 대신 하루 평균으로 비교한다
    compare = {
      prevDays,
      curDays: days.size,
      distancePerDayM: {
        prev: prevTotal.move.distanceM / prevDays,
        cur: total.move.distanceM / days.size,
      },
      movesPerDay: { prev: prevTotal.move.count / prevDays, cur: total.move.count / days.size },
      places: comparePlaces(prevTotal.places, total.places),
    };
  }

  return {
    refDate,
    topPlaces: labeled.slice(0, TOP_PLACE_COUNT),
    unlabeledVisits: total.places.find((p) => p.key === UNLABELED)?.visitCount ?? 0,
    halvesReady,
    halfTop: halvesReady && firstTop && secondTop ? { first: firstTop, second: secondTop } : null,
    rising,
    gone,
    monthlyM: monthlyDistance(stays),
    prevMonthlyM: prevStays.length > 0 ? monthlyDistance(prevStays) : null,
    sparseMonths,
    compare,
  };
}
