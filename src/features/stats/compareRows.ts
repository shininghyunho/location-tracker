import { fmtDuration } from '../../lib/date';
import { fmt, isRtl, t } from '../../i18n';

// 비교 표의 한 줄. 비교할 이전 값이 없으면 before와 change가 null이다
export interface CompareRow {
  name: string;
  before: string | null;
  after: string;
  change: string | null;
}

type Format = (v: number) => string;

// 아랍어에서는 부호가 숫자의 반대쪽으로 밀려 보이므로, 왼쪽부터 쓴다는 표시(U+200E)를 앞에 둔다
export const sign = (n: number) => (n === 0 ? '' : `${isRtl() ? '\u200e' : ''}${n > 0 ? '+' : '−'}`);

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
    change: diff === 0 ? t.stats.same : `${sign(diff)}${diffFormat(Math.abs(diff))}`,
  };
}

export const tenth = (v: number) => Math.round(v * 10);
// unit은 숫자에 단위를 붙이는 함수(t.stats.cell)
export const fmtTenth =
  (unit: (v: string) => string): Format =>
  (v) =>
    unit(fmt.fixed1(v / 10));

export const tenthRow = (
  name: string,
  before: number,
  after: number,
  unit: (v: string) => string,
) =>
  compareRow(name, tenth(before), tenth(after), fmtTenth(unit));

const toMin = (ms: number) => Math.round(ms / 60_000);

export const timeRow = (name: string, beforeMs: number | null, afterMs: number) =>
  compareRow(name, beforeMs === null ? null : toMin(beforeMs), toMin(afterMs), (v) =>
    fmtDuration(v * 60_000),
  );
