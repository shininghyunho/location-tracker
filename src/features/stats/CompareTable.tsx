import type { CompareRow } from './compareRows';
import { SUB } from './StatsCard';

const CELL = 'whitespace-nowrap ps-1.5';

// 일·주·월·연의 비교 표. heads가 없으면 비교할 값이 없는 것이라 제목 줄 없이 현재 값만 보여준다
export function CompareTable({
  heads,
  rows,
  nowrapName = false,
}: {
  heads: [string, string, string] | null;
  rows: CompareRow[];
  nowrapName?: boolean; // 이름 칸을 한 줄로 유지
}) {
  return (
    <table className="w-full text-end text-[13px] tabular-nums">
      {heads && (
        <thead className={SUB}>
          <tr>
            <th />
            {heads.map((h) => (
              <th key={h} className="pb-1.5 font-normal">
                {h}
              </th>
            ))}
          </tr>
        </thead>
      )}
      <tbody>
        {rows.map(({ name, before, after, change }) => (
          <tr key={name} className="border-t border-slate-900/10 dark:border-white/10">
            <th className={`${nowrapName ? 'whitespace-nowrap ' : ''}py-1.5 text-start font-normal`}>
              <bdi>{name}</bdi>
            </th>
            {before !== null && <td className={CELL}>{before}</td>}
            <td className={CELL}>{after}</td>
            {change !== null && <td className={`${CELL} font-bold`}>{change}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
