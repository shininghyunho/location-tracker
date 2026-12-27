import { fmtDuration } from '../../lib/date';

// 비교 표의 한 줄. 비교할 이전 값이 없으면 before와 change가 null이다
export interface CompareRow {
  name: string;
  before: string | null;
  after: string;
  change: string | null;
}

type Format = (v: number) => string;

// before와 after는 표시 단위로 먼저 반올림해서 넘긴다. 그래야 두 값의 차이와 변화 칸이 어긋나지 않는다
export function compareRow(
  name: string,
  before: number | null,
  after: number,
  format: Format,
  diffFormat: Format = format, // 변화 칸의 단위가 다를 때만
): CompareRow {
  if (before === null) return { name, before: null, after: format(after), change: null };
  const diff = after - before;
  return {
    name,
    before: format(before),
    after: format(after),
    change: diff === 0 ? '같음' : `${diff > 0 ? '+' : '−'}${diffFormat(Math.abs(diff))}`,
  };
}

export const tenth = (v: number) => Math.round(v * 10);
export const fmtTenth =
  (unit: string): Format =>
  (v) =>
    `${(v / 10).toFixed(1)}${unit}`;

export const tenthRow = (name: string, before: number, after: number, unit: string) =>
  compareRow(name, tenth(before), tenth(after), fmtTenth(unit));

const toMin = (ms: number) => Math.round(ms / 60_000);

export const timeRow = (name: string, beforeMs: number | null, afterMs: number) =>
  compareRow(name, beforeMs === null ? null : toMin(beforeMs), toMin(afterMs), (v) =>
    fmtDuration(v * 60_000),
  );
