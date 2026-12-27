// 날짜 문자열(YYYY-MM-DD)·시간 표기 공용 유틸 — 단일 타임존 가정(설계 §3)

export const HOUR_MS = 3_600_000;
export const DAY_MS = 86_400_000;

// 달력은 일요일부터, 주 통계와 요일별 표는 월요일부터 시작한다
export const WEEKDAYS_FROM_SUN = ['일', '월', '화', '수', '목', '금', '토'];
export const WEEKDAYS_FROM_MON = ['월', '화', '수', '목', '금', '토', '일'];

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

const DAY_NAMES = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

export function fmtDateWithDay(dateStr: string): string {
  return `${dateStr}(${DAY_NAMES[toDate(dateStr).getDay()]})`;
}

// '2026-07-05' → 5
export const dayNo = (dateStr: string) => Number(dateStr.slice(8, 10));

export function dayStartTs(dateStr: string): string {
  return `${dateStr}T00:00:00.000+09:00`;
}

export function fmtDuration(ms: number): string {
  const min = Math.round(ms / 60_000);
  const h = Math.floor(min / 60);
  return h > 0 ? `${h}시간 ${min % 60}분` : `${min}분`;
}
