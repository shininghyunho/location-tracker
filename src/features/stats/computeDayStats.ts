import { addDaysStr, DAY_MS, fmtDuration, fmtMonthDay, HOUR_MS, toDate } from '../../lib/date';
import { compareTs, dayMs, wallMs } from '../../lib/localTime';
import { median } from '../../lib/median';
import { computeStats, UNLABELED } from './computeStats';
import type { PlaceStat } from './computeStats';
import { countPlaces, findNewPlaces, HISTORY_MIN_DAYS } from './dayHistory';
import type { DayFacts, DayHistory, TimeSpan } from './dayHistory';
import { t } from '../../i18n';
import type { TextPart } from '../../i18n/richText';

// 아래 기준값은 실데이터(2026-12-27)로 결과를 보고 정했다 — 실사용하며 조정할 설정값
const USUAL_WINDOW_DAYS = 90; // '평소'를 구하는 기간
const USUAL_MIN_DAYS = 5; // 간 날이 이보다 적으면 평소를 말하지 않는다
const USUAL_MIN_DIFF_MS = HOUR_MS;
const USUAL_MIN_RATIO = 0.3;
const USUAL_LIMIT = 3;
const COMEBACK_DAYS = 30;
const RECORD_DAYS = 30; // 이만큼 나오지 않던 큰 값이어야 기록으로 알린다
const FAR_M = 50_000;
const MANY_PLACES = 6;
const LONG_STAY_MS = 20 * HOUR_MS;
const SPARSE_MS = 12 * HOUR_MS;

const isMilestone = (n: number) => n === 10 || n === 30 || (n > 0 && n % 50 === 0);

export interface Discovery {
  kind: string;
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

const records = (): {
  name: string;
  min: number;
  value: (d: DayFacts) => number;
  format: (v: number) => string;
}[] => [
  {
    name: t.stats.distance,
    min: 10_000,
    value: (d) => d.distanceM,
    format: t.stats.km,
  },
  { name: t.stats.trips, min: 5, value: (d) => d.moves, format: (v) => t.stats.cell.times(String(v)) },
  {
    name: t.stats.placesVisited,
    min: 5,
    value: (d) => d.places,
    format: (v) => t.stats.cell.places(String(v)),
  },
];

function findRecords(day: DayFacts, past: DayFacts[], today: string): Discovery[] {
  const year = day.date.slice(0, 4);
  const thisYear = past.filter((d) => d.date.startsWith(year));
  const found: Discovery[] = [];
  for (const { name, min, value, format } of records()) {
    const v = value(day);
    if (v < min) continue;
    const last = past.findLast((d) => value(d) >= v);
    if (last && daysBetween(last.date, day.date) < RECORD_DAYS) continue;
    let text = t.day.mostEver;
    if (last) {
      const lastYear = last.date.slice(0, 4);
      text =
        lastYear !== year && thisYear.length >= HISTORY_MIN_DAYS
          ? today.startsWith(year)
            ? t.day.mostThisYear
            : t.day.mostInYear(year)
          : t.day.mostSince(fmtMonthDay(last.date), lastYear !== year ? lastYear : null);
    }
    found.push({ kind: t.day.kinds.record, title: t.day.recordTitle(name, format(v)), text });
  }
  return found;
}

function findNew(history: DayHistory, date: string): Discovery[] {
  const { labels, unnamed } = findNewPlaces(history, date);
  const found: Discovery[] = labels.map((title) => ({
    kind: t.day.kinds.first,
    title,
    text: t.day.firstVisit,
  }));
  if (unnamed > 0) {
    found.push({
      kind: t.day.kinds.first,
      title: t.day.unnamedCount(unnamed),
      text: t.day.firstArea,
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

// 전날을 오늘과 같은 시각까지만 센다. untilMs(현지 시각)를 걸친 이동은 끝나지 않은 것이라 뺀다
function totalsUntil(history: DayHistory, date: string, untilMs: number): DayTotals | null {
  const fromMs = dayMs(date);
  const stays = history.stays.filter(
    (s) => wallMs(s.end_ts) > fromMs && wallMs(s.start_ts) < untilMs,
  );
  if (stays.length === 0) return null;
  const segs = history.segments.filter(
    (m) => m.startTs.slice(0, 10) === date && wallMs(m.startTs) + m.ms <= untilMs,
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
  if (!isToday && day.recordedMs < SPARSE_MS && day.moves < 3) return t.day.types.sparse;
  if (day.distanceM >= FAR_M) return t.day.types.far;
  if (day.places >= MANY_PLACES) return t.day.types.many;
  if (hasNew) return t.day.types.fresh;
  if (topMs >= LONG_STAY_MS || (day.moves <= 1 && day.recordedMs >= LONG_STAY_MS)) {
    return t.day.types.still;
  }
  if (isToday) return t.day.types.ongoing;
  return hasUsualDiff ? t.day.types.unusual : t.day.types.usual;
}

function summarize(day: DayFacts, top: PlaceStat | undefined): TextPart[][] {
  return [
    top ? t.day.longest(top.key, fmtDuration(top.durationMs)) : t.day.noNamed,
    day.moves > 0 ? t.day.moved(day.moves, t.stats.km(day.distanceM)) : t.day.notMoved,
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

  const nextDate = addDaysStr(date, 1);
  const fromMs = dayMs(date);
  const toMs = dayMs(nextDate);
  const stays = history.stays.filter((s) => wallMs(s.end_ts) > fromMs && wallMs(s.start_ts) < toMs);

  const { places: ranked, heatmap } = computeStats(stays, date, nextDate);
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
      fromH: toHour(wallMs(s.start_ts)),
      toH: toHour(wallMs(s.end_ts)),
    })),
    ...history.segments
      .map((m) => ({
        key: null,
        fromH: toHour(wallMs(m.startTs)),
        toH: toHour(wallMs(m.startTs) + m.ms),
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
      .map((v) => ({ kind: t.day.kinds.count, title: v.label, text: t.day.nthVisit(v.nth) })),
    ...visits.flatMap((v) => {
      const gap = v.prevEndDate === null ? 0 : daysBetween(v.prevEndDate, date);
      if (gap < COMEBACK_DAYS) return [];
      return { kind: t.day.kinds.comeback, title: v.label, text: t.day.backAfter(gap) };
    }),
  ];

  // 오늘은 아직 끝나지 않아 머문 시간이 평소보다 짧을 수밖에 없다
  const usual = isToday ? [] : findUsualDiffs(day, past);

  const prevDate = addDaysStr(date, -1);
  const lastTs = stays
    .map((s) => s.end_ts)
    .sort(compareTs)
    .at(-1)!; // 이 날의 기록이 있으므로 비지 않는다
  const cutoff = isToday && wallMs(lastTs) < toMs ? lastTs.slice(11, 16) : null;
  const prevDay = history.days[idx - 1];
  let prevTotals: DayTotals | null = null;
  if (cutoff !== null) {
    prevTotals = totalsUntil(history, prevDate, wallMs(lastTs) - DAY_MS);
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
