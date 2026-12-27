import type { Stay } from '../../db/stays';
import { addDaysStr, dayStartTs, fmtDuration } from '../../lib/date';
import { haversineM } from '../../lib/geo';
import { DEFAULT_STAY_PARAMS } from '../stays/stayParams';
import { median } from './computeDayStats';
import type { DayFacts, DayHistory, TimeSpan } from './computeDayStats';
import { countSleeps, HOME_MIN_TOTAL_NIGHTS, SLEEP_TIME, sleepStayByDate } from './computeMonthStats';
import { MOVE_MAX_GAP_MS, UNLABELED } from './computeStats';
import type { MoveSegment } from './computeStats';
import type { TextPart } from './yearSummary';

export const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'];
const HOUR_MS = 3_600_000;

// 아래 기준값은 실데이터(2026-12-27)로 결과를 보고 정했다 — 실사용하며 조정할 설정값
const PREV_WEEKS = 4; // '평소'를 구하는 직전 주 수
const MIN_RECORDED_DAYS = 5;
const MIN_ELAPSED_DAYS = 3; // 진행 중인 주는 이만큼 지나야 유형을 말한다
const AWAY_NIGHTS = 3;
const FAR_WINDOW_WEEKS = 12;
const FAR_MIN_WEEKS = 4;
const FAR_RATIO = 1.7; // 지난 주들의 이동 거리 중앙값의 몇 배부터 '멀리 이동한 주'인지
const FAR_MIN_M = 100_000;
const FAR_SIDE_SHARE = 0.6; // 이동 거리가 평일이나 주말 한쪽에 이만큼 몰리면 그쪽을 밝힌다
const HOMEBODY_DAYS = 3;
const OUT_DIFF_MS = 2 * HOUR_MS;
const MIN_WEEKDAYS = 3; // 평일 평균·중앙값을 구하는 데 필요한 날 수
const HABIT_MIN_WEEKS = 3; // 직전 4주 중 이만큼 간 곳은 자주 가는 곳이다
const HABIT_MIN_DAYS = 3; // 새로 다니기 시작한 곳도 한 주에 이만큼 가면 보여준다
const HABIT_LIMIT = 5;

export interface WeekDay {
  date: string;
  isFuture: boolean;
  recorded: boolean;
  spans: TimeSpan[];
  outMs: number; // 잔 곳을 떠나 있던 시간(이동 포함)
  distanceM: number;
  moves: number;
  places: number;
  firstOutH: number | null; // 첫 외출 시각(0~24). 외출이 없거나 기록 공백으로 알 수 없으면 null
}

export interface DayAverages {
  days: number;
  outMs: number;
  distanceM: number;
  moves: number;
  places: number;
}

export interface WeekTotals {
  distanceM: number;
  moves: number;
  outMs: number;
  outDays: number;
}

export interface PlaceHabit {
  key: string;
  prevDays: number[]; // 직전 4주에 간 날 수, 오래된 주부터
  days: number;
  usualDays: number; // prevDays의 평균
  status: string;
}

export interface WeekStatsResult {
  type: string;
  summary: TextPart[][];
  cutoff: { weekday: string; time: string } | null; // 진행 중인 주의 마지막 기록 시각
  recordedDays: number;
  elapsedDays: number;
  days: WeekDay[];
  split: { weekday: DayAverages; weekend: DayAverages } | null;
  firstOutMedianH: number | null; // 평일만
  habits: PlaceHabit[]; // 비교할 기록이 빠져 있으면 빈 배열
  compare: { prev: WeekTotals; cur: WeekTotals; prevDistancesM: number[] } | null;
}

type Sleeps = Map<string, Stay>;

const weekDates = (week: string) => Array.from({ length: 7 }, (_, i) => addDaysStr(week, i));
const sum = <T>(items: T[], value: (item: T) => number) =>
  items.reduce((total, item) => total + value(item), 0);

/** 날짜 하나를 untilMs까지만 본다. 진행 중인 주를 지난 주들과 같은 시점까지 비교하기 위함이다 */
function readDay(
  date: string,
  stays: Stay[],
  segments: MoveSegment[],
  sleeps: Sleeps,
  homes: Set<string>,
  untilMs: number,
) {
  const fromMs = Date.parse(dayStartTs(date));
  const toMs = Math.min(Date.parse(dayStartTs(addDaysStr(date, 1))), untilMs);
  // 여행 중 숙소에 있던 시간을 외출로 세지 않게, 그날과 다음 날 새벽에 머문 곳도 집처럼 본다
  const beds = [sleeps.get(date), sleeps.get(addDaysStr(date, 1))].filter((s) => s !== undefined);
  const isInside = (s: Stay) =>
    (s.label !== null && homes.has(s.label)) ||
    beds.some((b) =>
      b.label !== null && s.label !== null
        ? b.label === s.label
        : haversineM(b.lat, b.lng, s.lat, s.lng) <= DEFAULT_STAY_PARAMS.radiusM,
    );

  const spans: TimeSpan[] = [];
  let outMs = 0;
  const add = (key: string | null, start: number, end: number, isOut: boolean) => {
    const from = Math.max(start, fromMs);
    const to = Math.min(end, toMs);
    if (to <= from) return;
    spans.push({ key, fromH: (from - fromMs) / HOUR_MS, toH: (to - fromMs) / HOUR_MS });
    if (isOut) outMs += to - from;
  };
  for (const s of stays) {
    add(s.label ?? UNLABELED, Date.parse(s.start_ts), Date.parse(s.end_ts), !isInside(s));
  }
  let distanceM = 0;
  let moves = 0;
  for (const m of segments) {
    const start = Date.parse(m.startTs);
    add(null, start, start + m.ms, true);
    // untilMs를 걸친 이동은 끝나지 않은 것이라 뺀다
    if (start < fromMs || start >= toMs || start + m.ms > untilMs) continue;
    distanceM += m.distanceM;
    moves++;
  }
  return { spans: spans.sort((a, b) => a.fromH - b.fromH), outMs, distanceM, moves };
}

function firstOutHour(date: string, stays: Stay[], segments: MoveSegment[]): number | null {
  const wakeMs = Date.parse(date + SLEEP_TIME);
  const endMs = Date.parse(dayStartTs(addDaysStr(date, 1)));
  const first = segments
    .map((m) => Date.parse(m.startTs))
    .find((start) => start >= wakeMs && start < endMs);
  if (first === undefined) return null;
  // 첫 이동 전에 기록이 오래 비면 그 사이에 외출했을 수 있다
  const hasHole = stays.some((s, i) => {
    const next = stays[i + 1];
    const end = Date.parse(s.end_ts);
    return next && end >= wakeMs && end < first && Date.parse(next.start_ts) - end > MOVE_MAX_GAP_MS;
  });
  return hasHole ? null : (first - Date.parse(dayStartTs(date))) / HOUR_MS;
}

function averages(days: WeekDay[]): DayAverages {
  const n = days.length;
  return {
    days: n,
    outMs: sum(days, (d) => d.outMs) / n,
    distanceM: sum(days, (d) => d.distanceM) / n,
    moves: sum(days, (d) => d.moves) / n,
    places: sum(days, (d) => d.places) / n,
  };
}

const totals = (days: Omit<WeekTotals, 'outDays'>[]): WeekTotals => ({
  distanceM: sum(days, (d) => d.distanceM),
  moves: sum(days, (d) => d.moves),
  outMs: sum(days, (d) => d.outMs),
  outDays: days.filter((d) => d.moves > 0).length,
});

// 이 주 바로 앞 12주 가운데 7일이 모두 기록된 주의 이동 거리
function pastDistances(facts: Map<string, DayFacts>, week: string): number[] {
  return Array.from({ length: FAR_WINDOW_WEEKS }, (_, i) =>
    weekDates(addDaysStr(week, -7 * (i + 1))).flatMap((d) => facts.get(d) ?? []),
  )
    .filter((days) => days.length === 7)
    .map((days) => sum(days, (d) => d.distanceM));
}

// 위에서부터 먼저 맞는 유형 하나만 고른다
function weekType(
  days: WeekDay[],
  elapsedDays: number,
  isCurrent: boolean,
  awayNights: number,
  past: number[],
  split: WeekStatsResult['split'],
): string {
  const recorded = days.filter((d) => d.recorded);
  if (!isCurrent && recorded.length < MIN_RECORDED_DAYS) return '기록이 부족한 주';
  if (elapsedDays < MIN_ELAPSED_DAYS) return '아직 진행 중인 한 주';
  if (awayNights >= AWAY_NIGHTS) return '집이 아닌 곳에서 지낸 주';
  const distanceM = sum(days, (d) => d.distanceM);
  if (
    past.length >= FAR_MIN_WEEKS &&
    distanceM >= FAR_MIN_M &&
    distanceM >= median(past) * FAR_RATIO
  ) {
    const weekendShare = sum(days.slice(5), (d) => d.distanceM) / distanceM;
    if (weekendShare >= FAR_SIDE_SHARE) return '주말에 멀리 이동한 주';
    if (weekendShare <= 1 - FAR_SIDE_SHARE) return '평일에 멀리 이동한 주';
    return '멀리 이동한 주';
  }
  if (recorded.filter((d) => d.moves === 0).length >= HOMEBODY_DAYS) return '외출이 적은 주';
  if (!split) return isCurrent ? '아직 진행 중인 한 주' : '기록이 부족한 주';
  const diff = split.weekend.outMs - split.weekday.outMs;
  if (diff >= OUT_DIFF_MS) return '주말 외출이 길었던 주';
  if (diff <= -OUT_DIFF_MS) return '평일 외출이 길었던 주';
  return '평일과 주말이 비슷한 주';
}

function summarize(days: WeekDay[]): TextPart[][] {
  const lines: TextPart[][] = [];
  const recorded = days.filter((d) => d.recorded);
  const nameOf = (d: WeekDay) => `${WEEKDAYS[days.indexOf(d)]}요일`;
  const [longest] = [...recorded].sort((a, b) => b.outMs - a.outMs);
  if (longest.outMs >= HOUR_MS) {
    lines.push([
      { text: nameOf(longest), bold: true },
      { text: '에 가장 오래, ' },
      { text: fmtDuration(longest.outMs), bold: true },
      { text: ' 외출했습니다.' },
    ]);
  }
  const [farthest] = [...recorded].sort((a, b) => b.distanceM - a.distanceM);
  if (farthest.distanceM >= 1000) {
    const distanceM = sum(days, (d) => d.distanceM);
    lines.push([
      { text: '이동 거리는 ' },
      { text: `${Math.round(distanceM / 1000).toLocaleString()}km`, bold: true },
      { text: '이고, 그중 ' },
      { text: `${Math.round((farthest.distanceM / distanceM) * 100)}%`, bold: true },
      { text: `를 ${nameOf(farthest)}에 이동했습니다.` },
    ]);
  }
  const still = recorded.filter((d) => d.moves === 0);
  if (still.length > 0) {
    lines.push([
      { text: still.map(nameOf).join(', '), bold: true },
      { text: '에는 다른 곳으로 이동하지 않았습니다.' },
    ]);
  }
  return lines;
}

function habitStatus(days: number, usualDays: number): string {
  if (days - usualDays >= 1) return '평소보다 자주 감';
  if (days === 0 && usualDays > 0) return '이번 주는 안 감';
  if (days - usualDays <= -1) return '평소보다 덜 감';
  return '평소만큼 감';
}

function findHabits(
  history: DayHistory,
  week: string,
  prevWeeks: string[],
  homes: Set<string>,
  elapsedMs: number,
): PlaceHabit[] {
  const starts = [...prevWeeks, week];
  // 장소 → 주마다 간 날. 자주 가는 곳인지는 주 전체로, 날 수 비교는 같은 시점까지로 본다
  const byLabel = new Map<string, { all: Set<string>[]; cut: Set<string>[] }>();
  for (const v of history.visits) {
    if (homes.has(v.label) || v.startDate < starts[0]) continue;
    const i = starts.findLastIndex((w) => v.startDate >= w);
    if (v.startDate >= addDaysStr(starts[i], 7)) continue;
    let entry = byLabel.get(v.label);
    if (!entry) {
      entry = { all: starts.map(() => new Set()), cut: starts.map(() => new Set()) };
      byLabel.set(v.label, entry);
    }
    entry.all[i].add(v.startDate);
    if (Date.parse(v.startTs) - Date.parse(dayStartTs(starts[i])) < elapsedMs) {
      entry.cut[i].add(v.startDate);
    }
  }
  return [...byLabel]
    .filter(
      ([, { all }]) =>
        all.slice(0, PREV_WEEKS).filter((d) => d.size > 0).length >= HABIT_MIN_WEEKS ||
        all[PREV_WEEKS].size >= HABIT_MIN_DAYS,
    )
    .map(([key, { all, cut }]) => {
      const prevDays = cut.slice(0, PREV_WEEKS).map((d) => d.size);
      const usualDays = sum(prevDays, (n) => n) / PREV_WEEKS;
      const days = all[PREV_WEEKS].size;
      return { key, prevDays, days, usualDays, status: habitStatus(days, usualDays) };
    })
    .sort((a, b) => b.days - a.days || b.usualDays - a.usualDays)
    .slice(0, HABIT_LIMIT);
}

/** week는 그 주 월요일. 그 주의 체류 기록이 없으면 null */
export function computeWeekStats(
  history: DayHistory,
  week: string,
  today: string,
): WeekStatsResult | null {
  const facts = new Map(history.days.map((d) => [d.date, d]));
  const dates = weekDates(week);
  const isCurrent = today >= week && today <= dates[6];
  // 자정 직후처럼 오늘 기록이 아직 없으면 어제까지를 지난 날로 본다. 빠진 기록으로 치면 비교가 사라진다
  const elapsed = dates.filter((d) => d < today || (d === today && facts.has(d)));
  const recordedDays = elapsed.filter((d) => facts.has(d)).length;
  if (recordedDays === 0) return null;

  const sleeps = sleepStayByDate(history.stays);
  const homes = new Set(
    countSleeps([...sleeps.values()].map((s) => s.label ?? UNLABELED))
      .filter((s) => s.key !== UNLABELED && s.nights >= HOME_MIN_TOTAL_NIGHTS)
      .map((s) => s.key),
  );

  // 이 주와 직전 4주만 훑는다
  const prevWeeks = Array.from({ length: PREV_WEEKS }, (_, i) =>
    addDaysStr(week, -7 * (PREV_WEEKS - i)),
  );
  const windowFrom = dayStartTs(addDaysStr(prevWeeks[0], -1));
  const windowTo = dayStartTs(addDaysStr(week, 8));
  const stays = history.stays.filter((s) => s.end_ts > windowFrom && s.start_ts < windowTo);
  const segments = history.segments.filter(
    (m) => m.startTs >= windowFrom && m.startTs < windowTo,
  );
  const read = (date: string, untilMs = Infinity) =>
    readDay(date, stays, segments, sleeps, homes, untilMs);

  const days = dates.map((date): WeekDay => {
    const recorded = elapsed.includes(date) && facts.has(date);
    return {
      date,
      isFuture: date > today,
      recorded,
      ...read(date),
      places: facts.get(date)?.places ?? 0,
      firstOutH: recorded ? firstOutHour(date, stays, segments) : null,
    };
  });

  const weekStartMs = Date.parse(dayStartTs(week));
  const lastDate = elapsed[elapsed.length - 1];
  let cutoff: WeekStatsResult['cutoff'] = null;
  let elapsedMs = Infinity;
  if (isCurrent) {
    const nextDay = dayStartTs(addDaysStr(lastDate, 1));
    const lastTs = stays.reduce((max, s) => (s.end_ts > max ? s.end_ts : max), dayStartTs(week));
    const isDayOver = lastTs >= nextDay;
    elapsedMs = Date.parse(isDayOver ? nextDay : lastTs) - weekStartMs;
    cutoff = {
      weekday: WEEKDAYS[elapsed.length - 1],
      time: isDayOver ? '24:00' : lastTs.slice(11, 16),
    };
  }

  const recorded = days.filter((d) => d.recorded);
  const weekdays = days.slice(0, 5).filter((d) => d.recorded);
  const weekend = days.slice(5).filter((d) => d.recorded);
  const split =
    weekdays.length >= MIN_WEEKDAYS && weekend.length >= (isCurrent ? 1 : 2)
      ? { weekday: averages(weekdays), weekend: averages(weekend) }
      : null;

  // 합계를 견주므로 어느 한 날이라도 기록이 빠지면 비교하지 않는다
  const comparable =
    recordedDays === elapsed.length && prevWeeks.flatMap(weekDates).every((d) => facts.has(d));
  let compare: WeekStatsResult['compare'] = null;
  if (comparable) {
    const prev = prevWeeks.map((w) =>
      totals(
        weekDates(w)
          .slice(0, elapsed.length)
          .map((d) => read(d, Date.parse(dayStartTs(w)) + elapsedMs)),
      ),
    );
    compare = {
      prev: {
        distanceM: sum(prev, (t) => t.distanceM) / PREV_WEEKS,
        moves: sum(prev, (t) => t.moves) / PREV_WEEKS,
        outMs: sum(prev, (t) => t.outMs) / PREV_WEEKS,
        outDays: sum(prev, (t) => t.outDays) / PREV_WEEKS,
      },
      cur: totals(days),
      prevDistancesM: prev.map((t) => t.distanceM),
    };
  }

  const awayNights = recorded.filter((d) => {
    const bed = sleeps.get(d.date);
    return bed && !(bed.label !== null && homes.has(bed.label));
  }).length;
  const firstOuts = weekdays.flatMap((d) => d.firstOutH ?? []);
  return {
    type: weekType(days, elapsed.length, isCurrent, awayNights, pastDistances(facts, week), split),
    summary: summarize(days),
    cutoff,
    recordedDays,
    elapsedDays: elapsed.length,
    days,
    split,
    firstOutMedianH: firstOuts.length >= MIN_WEEKDAYS ? median(firstOuts) : null,
    habits: comparable ? findHabits(history, week, prevWeeks, homes, elapsedMs) : [],
    compare,
  };
}
