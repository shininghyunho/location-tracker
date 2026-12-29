export const deviceOffsetMin = (epochMs: number) => -new Date(epochMs).getTimezoneOffset();

// 저장하는 시각의 형식: 기록을 남긴 곳의 시계와 UTC와의 차이 (예: 2026-07-17T13:33:09.000+09:00).
// offsetMin을 주지 않으면 폰의 시간대를 쓴다
export function toLocalIso(epochMs: number, offsetMin = deviceOffsetMin(epochMs)): string {
  const sign = offsetMin >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMin);
  const pad = (n: number) => String(n).padStart(2, '0');
  const wall = new Date(epochMs + offsetMin * 60_000).toISOString().slice(0, -1);
  return `${wall}${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}
