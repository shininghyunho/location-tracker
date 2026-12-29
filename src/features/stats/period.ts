import { t } from '../../i18n';
import {
  addDaysStr,
  fmtMonth,
  fmtMonthDay,
  fmtWeekday,
  toDate,
  toDateStr,
} from '../../lib/date';

// 기간은 날짜로 나타낸다. 어느 날의 기록인지는 기록을 남긴 곳의 날짜로 정한다(ADR-027)
export type PeriodUnit = 'day' | 'week' | 'month' | 'year';

// 주는 월요일 시작(설계 §결정 표)
export function startOfPeriod(unit: PeriodUnit, dateStr: string): string {
  if (unit === 'day') return dateStr;
  if (unit === 'year') return `${dateStr.slice(0, 4)}-01-01`;
  if (unit === 'month') return `${dateStr.slice(0, 7)}-01`;
  const d = toDate(dateStr);
  const fromMonday = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - fromMonday);
  return toDateStr(d);
}

export function shiftPeriod(unit: PeriodUnit, anchor: string, delta: number): string {
  if (unit === 'day') return addDaysStr(anchor, delta);
  if (unit === 'week') return addDaysStr(anchor, delta * 7);
  if (unit === 'year') return `${Number(anchor.slice(0, 4)) + delta}-01-01`;
  const d = toDate(anchor);
  d.setMonth(d.getMonth() + delta);
  return startOfPeriod('month', toDateStr(d));
}

export interface PeriodRange {
  fromDate: string;
  toDate: string; // 배타 — 다음 기간의 첫날
}

export function periodRange(unit: PeriodUnit, anchor: string): PeriodRange {
  return { fromDate: anchor, toDate: shiftPeriod(unit, anchor, 1) };
}

export function periodLabel(unit: PeriodUnit, anchor: string): string {
  if (unit === 'day') return t.date.periodDay(anchor, fmtWeekday(anchor), fmtMonthDay(anchor));
  if (unit === 'year') return t.date.year(Number(anchor.slice(0, 4)));
  if (unit === 'month') return fmtMonth(anchor);
  const last = addDaysStr(anchor, 6);
  return t.date.periodWeek(anchor, last, fmtMonthDay(anchor), fmtMonthDay(last));
}

export function isCurrentPeriod(unit: PeriodUnit, anchor: string, today: string): boolean {
  return startOfPeriod(unit, today) === anchor;
}
