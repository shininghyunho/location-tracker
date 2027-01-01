// 날짜 문자열(YYYY-MM-DD)·시간 표기 공용 유틸 — 시각(ts)을 날짜로 나누는 계산은 localTime.ts에 있다

import { fmt, t } from '../i18n';

export const HOUR_MS = 3_600_000;
export const DAY_MS = 86_400_000;

// 달력은 일요일부터, 주 통계와 요일별 표는 월요일부터 시작한다
const weekdaysFrom = (firstDate: string) =>
  Array.from({ length: 7 }, (_, i) => fmtWeekday(addDaysStr(firstDate, i)));
export const weekdaysFromSun = () => weekdaysFrom('2026-01-04');
export const weekdaysFromMon = () => weekdaysFrom('2026-01-05');

// 정오 기준 Date — 자정 기준이면 타임존 경계에서 날짜가 밀릴 수 있다
export function toDate(dateStr: string): Date {
  return new Date(`${dateStr}T12:00:00`);
}

export function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function todayStr(): string {
  return toDateStr(new Date());
}

export function addDaysStr(dateStr: string, delta: number): string {
  const d = toDate(dateStr);
  d.setDate(d.getDate() + delta);
  return toDateStr(d);
}

// from에서 to까지 며칠인지. to가 더 이르면 음수.
// 서머타임이 바뀌는 날은 23시간이나 25시간이라 반올림한다
export const daysBetween = (from: string, to: string) =>
  Math.round((toDate(to).getTime() - toDate(from).getTime()) / DAY_MS);

// 아래 표기는 모두 지금 고른 언어를 따른다. 예시는 한국어
export const fmtWeekday = (dateStr: string) => fmt.weekday(toDate(dateStr)); // '일'
export const fmtWeekdayLong = (dateStr: string) => fmt.weekdayLong(toDate(dateStr)); // '일요일'
export const fmtMonthDay = (dateStr: string) => fmt.monthDay(toDate(dateStr)); // '7월 5일'
export const fmtMonthDayWeekday = (dateStr: string) =>
  t.date.monthDayWeekday(fmtMonthDay(dateStr), fmtWeekday(dateStr)); // '7월 5일 (일)'
export const fmtMonth = (dateStr: string) => t.date.month(dateStr, fmt.monthName(toDate(dateStr))); // '2026-07'
export const fmtMonthName = (idx: number) => fmt.monthName(new Date(2026, idx, 1)); // 0 → '1월'

export const fmtDateWithDay = (dateStr: string) =>
  t.date.withWeekday(dateStr, fmtWeekday(dateStr), fmtMonthDay(dateStr)); // '2026-07-05 (일요일)'

// '2026-07-05' → 5
export const dayNo = (dateStr: string) => Number(dateStr.slice(8, 10));

export function fmtDuration(ms: number): string {
  const min = Math.round(ms / 60_000);
  const h = Math.floor(min / 60);
  return t.date.duration(h, min % 60);
}
