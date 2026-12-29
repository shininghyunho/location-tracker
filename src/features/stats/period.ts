import { t } from '../../i18n';
import {
  addDaysStr,
  dayStartTs,
  fmtMonth,
  fmtMonthDay,
  fmtWeekday,
  toDate,
  toDateStr,
} from '../../lib/date';

// 기간 경계를 ts와 같은 +09:00 고정 포맷 문자열로 만들어 사전순 비교로 자른다 — 단일 타임존 가정(설계 §3)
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
  fromTs: string;
  toTs: string; // 배타 — 다음 기간 시작 자정
}

export function periodRange(unit: PeriodUnit, anchor: string): PeriodRange {
  return { fromTs: dayStartTs(anchor), toTs: dayStartTs(shiftPeriod(unit, anchor, 1)) };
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
