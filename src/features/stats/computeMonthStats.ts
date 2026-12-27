import type { Stay } from '../../db/stays';
import { addDaysStr } from '../../lib/date';
import { findNewPlaces, HISTORY_MIN_DAYS, median } from './computeDayStats';
import type { DayFacts, DayHistory } from './computeDayStats';
import { MOVE_MAX_GAP_MS, UNLABELED } from './computeStats';
import { shiftPeriod } from './period';
import { josa } from './yearSummary';
import type { TextPart } from './yearSummary';

// 아래 기준값은 실데이터(2026-12-27)로 결과를 보고 정했다 — 실사용하며 조정할 설정값
export const SLEEP_TIME = 'T04:00:00.000+09:00'; // 이 시각에 머문 곳을 그날 잔 곳으로 본다
const HOME_MIN_NIGHTS = 3; // 한 달에 이만큼 잔 곳은 들르는 곳이 아니라 지내는 곳이다
export const HOME_MIN_TOTAL_NIGHTS = 20; // 전체 기간에 이만큼 잔 곳은 그 달에 하루만 들러도 지내는 곳이다
const MIN_DAYS = 10;
const MIN_RECORDED_RATIO = 0.8; // 기록이 이보다 많이 빠지면 간격·유형을 말하지 않는다
const FAR_RATIO = 1.7; // 지난 달들의 하루 평균 이동 거리 중앙값의 몇 배부터 '멀리 이동한 달'인지
const FAR_MIN_MONTHS = 3;
const SECOND_HOME_NIGHTS = 5;
const OFTEN_DAYS = 12;
const HOMEBODY_DAYS = 8;
const TOP3_SHARE = 0.45;
const TOP3_MIN_M = 150_000;
const ROUTE_MIN = 3;
const ROUTE_LIMIT = 5;
const REGULAR_MIN_DAYS = 4;
const REGULAR_LIMIT = 4;
const COMPARE_PLACE_LIMIT = 3;
const KEY_DAY_LIMIT = 3;

export interface SleepCount {
  key: string;
  nights: number;
}

export interface MonthDay {
  date: string;
  isFuture: boolean;
  recorded: boolean;
  sleep: string | null; // 그날 잔 곳. 기록이 없으면 null
  distanceM: number;
  moves: number;
}

export interface KeyDay {
  date: string;
  reason: string;
  value: string;
  labels: string[]; // 지내는 곳을 뺀 이름 있는 장소
  unnamed: number;
}

export interface Route {
  from: string;
  to: string;
  count: number; // 두 방향 합계
}

export interface RegularPlace {
  key: string;
  dates: string[];
  gapDays: number; // 간 날 사이의 평균 일수
  maxGapDays: number;
  prevGapDays: number | null;
}

export interface Streak {
  name: string;
  days: number;
  from: string;
  to: string;
}

export interface NewPlace {
  key: string;
  date: string;
  visitCount: number;
}

export interface MonthAverages {
  recordedDays: number;
  distanceM: number;
  moves: number;
  places: number;
  outRatio: number;
}

export interface MonthCompare {
  cur: MonthAverages;
  prev: MonthAverages;
  places: { key: string; cur: number; prev: number }[]; // 일주일에 간 날 수
}

export interface MonthStatsResult {
  type: string;
  summary: TextPart[][];
  recordedDays: number;
  elapsedDays: number;
  days: MonthDay[];
  sleeps: SleepCount[]; // 많이 잔 순
  sleepOrder: string[]; // 전체 기간에 많이 잔 순 — 장소 색이 달마다 바뀌지 않게 하는 기준
  keyDays: KeyDay[];
  routes: Route[];
  regulars: RegularPlace[] | null; // 기록이 부족하면 null
  streaks: Streak[];
  newPlaces: NewPlace[] | null; // 기록 초반이라 모든 곳이 처음이면 null
  newUnnamed: { date: string; count: number }[];
  compare: MonthCompare | null;
}

interface MonthData {
  dates: string[]; // 오늘까지의 날짜
  recorded: DayFacts[];
  sleeps: SleepCount[];
  homes: Set<string>;
  visitDates: Map<string, string[]>; // 지내는 곳을 뺀 장소 → 간 날
  distanceM: number;
  enough: boolean;
}

const dayNo = (date: string) => Number(date.slice(8, 10));
const sumDistance = (days: DayFacts[]) => days.reduce((sum, d) => sum + d.distanceM, 0);

function monthDates(month: string): string[] {
  const dates: string[] = [];
  const next = shiftPeriod('month', month, 1);
  for (let d = month; d < next; d = addDaysStr(d, 1)) dates.push(d);
  return dates;
}

/** 날짜 → 그날 새벽에 머문 체류. 주 통계도 같은 규칙을 쓴다 */
export function sleepStayByDate(stays: Stay[]): Map<string, Stay> {
  const map = new Map<string, Stay>();
  for (const s of stays) {
    for (let d = s.start_ts.slice(0, 10); d + SLEEP_TIME < s.end_ts; d = addDaysStr(d, 1)) {
      if (s.start_ts <= d + SLEEP_TIME) map.set(d, s);
    }
  }
  return map;
}

const sleepByDate = (stays: Stay[]) =>
  new Map([...sleepStayByDate(stays)].map(([d, s]) => [d, s.label ?? UNLABELED]));

export function countSleeps(keys: Iterable<string>): SleepCount[] {
  const counts = new Map<string, number>();
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
  return [...counts]
    .map(([key, nights]) => ({ key, nights }))
    .sort((a, b) => b.nights - a.nights);
}

function collectMonth(
  history: DayHistory,
  month: string,
  today: string,
  sleepOf: Map<string, string>,
  totalSleeps: SleepCount[],
): MonthData {
  const prefix = month.slice(0, 7);
  const dates = monthDates(month).filter((d) => d <= today);
  const recorded = history.days.filter((d) => d.date.startsWith(prefix) && d.date <= today);
  const sleeps = countSleeps(dates.flatMap((d) => sleepOf.get(d) ?? []));
  const homes = new Set(
    [
      ...totalSleeps.filter((s) => s.nights >= HOME_MIN_TOTAL_NIGHTS),
      ...sleeps.filter((s) => s.nights >= HOME_MIN_NIGHTS),
    ]
      .map((s) => s.key)
      .filter((key) => key !== UNLABELED),
  );
  const visitDates = new Map<string, string[]>();
  for (const v of history.visits) {
    if (!v.startDate.startsWith(prefix) || homes.has(v.label)) continue;
    const list = visitDates.get(v.label) ?? [];
    if (list.at(-1) !== v.startDate) list.push(v.startDate);
    visitDates.set(v.label, list);
  }
  return {
    dates,
    recorded,
    sleeps,
    homes,
    visitDates,
    distanceM: sumDistance(recorded),
    enough: dates.length >= MIN_DAYS && recorded.length >= dates.length * MIN_RECORDED_RATIO,
  };
}

const labeledSleeps = (m: MonthData) => m.sleeps.filter((s) => s.key !== UNLABELED);
const byDaysDesc = (m: MonthData) =>
  [...m.visitDates].sort(([, a], [, b]) => b.length - a.length);

function movedHome(cur: MonthData, prev: MonthData): { from: string; to: string } | null {
  const from = labeledSleeps(prev)[0]?.key;
  const to = labeledSleeps(cur)[0]?.key;
  return cur.enough && prev.enough && from && to && from !== to ? { from, to } : null;
}

// 이 달 전에 기록이 충분했던 달들의 하루 평균 이동 거리
function pastDailyDistances(history: DayHistory, month: string): number[] {
  const byMonth = new Map<string, DayFacts[]>();
  for (const d of history.days) {
    if (d.date >= month) break;
    const key = d.date.slice(0, 7);
    byMonth.set(key, [...(byMonth.get(key) ?? []), d]);
  }
  return [...byMonth.values()]
    .filter((days) => days.length >= MIN_DAYS)
    .map((days) => sumDistance(days) / days.length);
}

// 위에서부터 먼저 맞는 유형 하나만 고른다
function monthType(m: MonthData, moved: boolean, pastDaily: number[], isCurrent: boolean): string {
  if (isCurrent && m.dates.length < MIN_DAYS) return '아직 진행 중인 달';
  if (!m.enough) return '기록이 부족한 달';
  if (moved) return '지내는 곳이 바뀐 달';
  const daily = m.distanceM / m.recorded.length;
  if (pastDaily.length >= FAR_MIN_MONTHS && daily >= median(pastDaily) * FAR_RATIO) {
    return '멀리 이동한 달';
  }
  const lived = labeledSleeps(m).filter((s) => s.nights >= SECOND_HOME_NIGHTS).length;
  if (lived >= 2) return `${lived === 2 ? '두' : '여러'} 곳에서 지낸 달`;
  const [often] = byDaysDesc(m);
  if (often && often[1].length >= OFTEN_DAYS) return `${often[0]}에 자주 간 달`;
  if (m.recorded.filter((d) => d.moves === 0).length >= HOMEBODY_DAYS) return '외출이 적은 달';
  return '평소와 비슷한 달';
}

function summarize(m: MonthData, moved: { from: string; to: string } | null): TextPart[][] {
  const lines: TextPart[][] = [];
  const [first, second] = labeledSleeps(m);
  if (moved) {
    lines.push([
      { text: '가장 많이 잔 곳이 ' },
      { text: `${moved.from}에서 ${moved.to}${josa(moved.to, '으로')}`, bold: true },
      { text: ' 바뀌었습니다.' },
    ]);
  } else if (first) {
    const line: TextPart[] = [{ text: first.key, bold: true }, { text: `에서 ${first.nights}일` }];
    if (second && second.nights >= HOME_MIN_NIGHTS) {
      line.push(
        { text: ', ' },
        { text: second.key, bold: true },
        { text: `에서 ${second.nights}일` },
      );
    }
    lines.push([...line, { text: ' 잤습니다.' }]);
  }

  const [often] = byDaysDesc(m);
  if (often && often[1].length >= 3) {
    lines.push([
      { text: '지낸 곳을 빼면 ' },
      { text: often[0], bold: true },
      { text: '에 가장 자주, ' },
      { text: `${often[1].length}일`, bold: true },
      { text: ' 갔습니다.' },
    ]);
  }

  const top3 = m.recorded
    .map((d) => d.distanceM)
    .sort((a, b) => b - a)
    .slice(0, 3)
    .reduce((sum, v) => sum + v, 0);
  if (m.enough && m.distanceM >= TOP3_MIN_M && top3 >= m.distanceM * TOP3_SHARE) {
    lines.push([
      { text: `이동 거리 ${Math.round(m.distanceM / 1000).toLocaleString()}km 중 ` },
      { text: `${Math.round((top3 / m.distanceM) * 100)}%`, bold: true },
      { text: '를 3일 동안 이동했습니다.' },
    ]);
  }
  return lines;
}

function findKeyDays(m: MonthData, newCount: Map<string, number>): KeyDay[] {
  const found: KeyDay[] = [];
  const add = (
    reason: string,
    score: (d: DayFacts) => number,
    min: number,
    format: (v: number) => string,
  ) => {
    // 같은 날이 두 번 나오지 않게 이미 고른 날은 건너뛴다
    const [day] = m.recorded
      .filter((d) => !found.some((f) => f.date === d.date))
      .sort((a, b) => score(b) - score(a) || b.distanceM - a.distanceM);
    if (!day || score(day) < min) return;
    found.push({
      date: day.date,
      reason,
      value: format(score(day)),
      labels: [...day.msByLabel.keys()].filter((key) => !m.homes.has(key)),
      unnamed: day.places - day.msByLabel.size,
    });
  };
  const km = (v: number) => `${(v / 1000).toFixed(1)}km`;
  add('가장 멀리 이동한 날', (d) => d.distanceM, 10_000, km);
  add('여러 곳에 들른 날', (d) => d.places, 4, (v) => `${v}곳`);
  add('새로운 곳에 많이 간 날', (d) => newCount.get(d.date) ?? 0, 2, (v) => `새로운 곳 ${v}곳`);
  while (found.length < KEY_DAY_LIMIT) {
    const before = found.length;
    add('그다음 멀리 이동한 날', (d) => d.distanceM, 10_000, km);
    if (found.length === before) break;
  }
  return found;
}

function findRoutes(stays: Stay[], month: string, sleeps: SleepCount[]): Route[] {
  const prefix = month.slice(0, 7);
  const nights = new Map(sleeps.map((s) => [s.key, s.nights]));
  const routes = new Map<string, Route>();
  for (const [i, next] of stays.entries()) {
    const prev = stays[i - 1];
    if (!prev || !next.start_ts.startsWith(prefix)) continue;
    if (prev.label === null || next.label === null || prev.label === next.label) continue;
    if (Date.parse(next.start_ts) - Date.parse(prev.end_ts) > MOVE_MAX_GAP_MS) continue;
    // 방향을 합치되 지내는 곳을 앞에 쓴다
    const [from, to] = [prev.label, next.label].sort(
      (a, b) => (nights.get(b) ?? 0) - (nights.get(a) ?? 0) || (a < b ? -1 : 1),
    );
    const key = JSON.stringify([from, to]);
    const route = routes.get(key) ?? { from, to, count: 0 };
    route.count++;
    routes.set(key, route);
  }
  return [...routes.values()]
    .filter((r) => r.count >= ROUTE_MIN)
    .sort((a, b) => b.count - a.count)
    .slice(0, ROUTE_LIMIT);
}

function averageGap(dates: string[]): number {
  return (dayNo(dates[dates.length - 1]) - dayNo(dates[0])) / (dates.length - 1);
}

function findRegulars(cur: MonthData, prev: MonthData): RegularPlace[] {
  return byDaysDesc(cur)
    .filter(([, dates]) => dates.length >= REGULAR_MIN_DAYS)
    .slice(0, REGULAR_LIMIT)
    .map(([key, dates]) => {
      const before = prev.enough ? (prev.visitDates.get(key) ?? []) : [];
      return {
        key,
        dates,
        gapDays: averageGap(dates),
        maxGapDays: Math.max(...dates.slice(1).map((d, i) => dayNo(d) - dayNo(dates[i]))),
        prevGapDays: before.length >= REGULAR_MIN_DAYS ? averageGap(before) : null,
      };
    });
}

function longestRun(dates: string[], ok: (date: string) => boolean): Omit<Streak, 'name'> | null {
  let best: Omit<Streak, 'name'> | null = null;
  let start = 0;
  for (const [i, d] of dates.entries()) {
    if (!ok(d)) {
      start = i + 1;
    } else if (i - start + 1 > (best?.days ?? 1)) {
      best = { days: i - start + 1, from: dates[start], to: d };
    }
  }
  return best;
}

function findStreaks(m: MonthData, sleepOf: Map<string, string>): Streak[] {
  const moves = new Map(m.recorded.map((d) => [d.date, d.moves]));
  const longest = (runs: (Streak | null)[]) =>
    runs.reduce<Streak | null>((best, r) => (r && r.days > (best?.days ?? 0) ? r : best), null);
  const named = (name: string, ok: (d: string) => boolean): Streak | null => {
    const run = longestRun(m.dates, ok);
    return run && { name, ...run };
  };
  return [
    longest(byDaysDesc(m).map(([key, dates]) => named(`${key}에 간 날`, (d) => dates.includes(d)))),
    longest(labeledSleeps(m).map(({ key }) => named(`${key}에서 잔 날`, (d) => sleepOf.get(d) === key))),
    named('외출한 날', (d) => (moves.get(d) ?? 0) > 0),
    named('외출하지 않은 날', (d) => moves.get(d) === 0),
  ].filter((s) => s !== null);
}

function averages(m: MonthData): MonthAverages {
  const n = m.recorded.length;
  const mean = (value: (d: DayFacts) => number) =>
    m.recorded.reduce((sum, d) => sum + value(d), 0) / n;
  return {
    recordedDays: n,
    distanceM: mean((d) => d.distanceM),
    moves: mean((d) => d.moves),
    places: mean((d) => d.places),
    outRatio: mean((d) => (d.moves > 0 ? 1 : 0)),
  };
}

// 달마다 기록된 날 수가 달라 합계가 아니라 기록이 있는 날의 평균으로 견준다
function compareMonths(cur: MonthData, prev: MonthData): MonthCompare | null {
  if (cur.recorded.length < MIN_DAYS || prev.recorded.length < MIN_DAYS) return null;
  const visitDays = (m: MonthData, key: string) => m.visitDates.get(key)?.length ?? 0;
  const perWeek = (m: MonthData, key: string) => (visitDays(m, key) / m.recorded.length) * 7;
  const places = [...new Set([...cur.visitDates.keys(), ...prev.visitDates.keys()])]
    .filter(
      (key) =>
        !cur.homes.has(key) &&
        !prev.homes.has(key) &&
        Math.max(visitDays(cur, key), visitDays(prev, key)) >= REGULAR_MIN_DAYS,
    )
    .map((key) => ({ key, cur: perWeek(cur, key), prev: perWeek(prev, key) }))
    .sort((a, b) => Math.abs(b.cur - b.prev) - Math.abs(a.cur - a.prev))
    .slice(0, COMPARE_PLACE_LIMIT);
  return { cur: averages(cur), prev: averages(prev), places };
}

/** month는 'YYYY-MM-01'. 그 달의 체류 기록이 없으면 null */
export function computeMonthStats(
  history: DayHistory,
  month: string,
  today: string,
): MonthStatsResult | null {
  const sleepOf = sleepByDate(history.stays);
  const totalSleeps = countSleeps(sleepOf.values());
  const cur = collectMonth(history, month, today, sleepOf, totalSleeps);
  if (cur.recorded.length === 0) return null;
  const prev = collectMonth(history, shiftPeriod('month', month, -1), today, sleepOf, totalSleeps);
  const moved = movedHome(cur, prev);

  // 기록 초반 30일은 모든 곳이 처음이라 세지 않는다
  const firstIdx = history.days.findIndex((d) => d.date === cur.recorded[0].date);
  const newCount = new Map<string, number>();
  const newPlaces: NewPlace[] = [];
  const newUnnamed: { date: string; count: number }[] = [];
  for (const [i, { date }] of cur.recorded.entries()) {
    if (firstIdx + i < HISTORY_MIN_DAYS) continue;
    const { labels, unnamed } = findNewPlaces(history, date);
    newCount.set(date, labels.length + unnamed);
    if (unnamed > 0) newUnnamed.push({ date, count: unnamed });
    for (const key of labels) {
      const visitCount = history.visits.filter(
        (v) => v.label === key && v.startDate.startsWith(month.slice(0, 7)),
      ).length;
      newPlaces.push({ key, date, visitCount });
    }
  }

  const facts = new Map(cur.recorded.map((d) => [d.date, d]));
  return {
    type: monthType(
      cur,
      moved !== null,
      pastDailyDistances(history, month),
      today < shiftPeriod('month', month, 1),
    ),
    summary: summarize(cur, moved),
    recordedDays: cur.recorded.length,
    elapsedDays: cur.dates.length,
    days: monthDates(month).map((date) => ({
      date,
      isFuture: date > today,
      recorded: facts.has(date),
      sleep: date > today ? null : (sleepOf.get(date) ?? null),
      distanceM: facts.get(date)?.distanceM ?? 0,
      moves: facts.get(date)?.moves ?? 0,
    })),
    sleeps: cur.sleeps,
    sleepOrder: totalSleeps.map((s) => s.key).filter((key) => key !== UNLABELED),
    keyDays: findKeyDays(cur, newCount),
    routes: findRoutes(history.stays, month, cur.sleeps),
    regulars: cur.enough ? findRegulars(cur, prev) : null,
    streaks: findStreaks(cur, sleepOf),
    newPlaces: firstIdx + cur.recorded.length > HISTORY_MIN_DAYS ? newPlaces : null,
    newUnnamed,
    compare: compareMonths(cur, prev),
  };
}
