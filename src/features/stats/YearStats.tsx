import { useMemo } from 'react';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Stay } from '../../db/stays';
import { getStaysByRange } from '../../db/stays';
import { computeYearStats } from './computeYearStats';
import type { YearCompare } from './computeYearStats';
import { MonthlyDistanceChart } from './MonthlyDistanceChart';
import { periodRange } from './period';
import { changePct, fmtMonthDay, yearSummary } from './yearSummary';

const HOUR_MS = 3_600_000;

// 순위마다 다른 색 — 막대 바로 위에 이름이 있어 색만으로 구분하지 않는다
const RANK_COLORS = [
  'bg-blue-500',
  'bg-orange-500',
  'bg-emerald-500',
  'bg-pink-500',
  'bg-violet-500',
  'bg-yellow-500',
  'bg-cyan-500',
  'bg-red-500',
  'bg-lime-500',
  'bg-yellow-700',
];

const SUB = 'text-xs text-slate-500 dark:text-slate-400';

function Card({ title, desc, children }: { title: string; desc?: string; children: ReactNode }) {
  return (
    <section className="break-keep rounded-lg bg-white p-3 text-sm text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100">
      <h3 className="font-bold">{title}</h3>
      {desc && <p className={SUB}>{desc}</p>}
      <div className="pt-2.5">{children}</div>
    </section>
  );
}

const signed = (n: number, unit: string) =>
  `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toLocaleString()}${unit}`;

function CompareTable({ year, compare }: { year: number; compare: YearCompare }) {
  const pct = (v: { prev: number; cur: number }) => {
    const p = changePct(v);
    return p === null ? '-' : signed(p, '%');
  };
  const { distancePerDayM: dist, movesPerDay: moves } = compare;
  const rows = [
    {
      name: '하루 평균 이동 거리',
      prev: `${(dist.prev / 1000).toFixed(1)}km`,
      cur: `${(dist.cur / 1000).toFixed(1)}km`,
      change: pct(dist),
    },
    {
      name: '하루 평균 이동 횟수',
      prev: `${moves.prev.toFixed(1)}회`,
      cur: `${moves.cur.toFixed(1)}회`,
      change: pct(moves),
    },
    ...compare.places.map((p) => ({
      name: `${p.name} 방문${p.labelCount > 1 ? ` (${p.labelCount}곳 합계)` : ''}`,
      prev: `${p.prev.toLocaleString()}회`,
      cur: `${p.cur.toLocaleString()}회`,
      change: signed(p.cur - p.prev, '회'),
    })),
  ];
  return (
    <>
      <table className="w-full text-right text-[13px] tabular-nums">
        <thead className={SUB}>
          <tr>
            <th />
            <th className="pb-1.5 font-normal">{year - 1}년</th>
            <th className="pb-1.5 font-normal">{year}년</th>
            <th className="pb-1.5 font-normal">변화</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name} className="border-t border-slate-200 dark:border-slate-700">
              <th className="py-1.5 text-left font-normal">{r.name}</th>
              <td className="whitespace-nowrap pl-1.5">{r.prev}</td>
              <td className="whitespace-nowrap pl-1.5">{r.cur}</td>
              <td className="whitespace-nowrap pl-1.5 font-bold">{r.change}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={`pt-2.5 ${SUB}`}>
        하루 평균은 기록이 있는 날({year - 1}년 {compare.prevDays}일, {year}년 {compare.curDays}
        일)로 나눴습니다. 이름을 붙이지 않은 방문은 장소별 횟수에 들어가지 않습니다.
      </p>
    </>
  );
}

interface YearStatsProps {
  stays: Stay[];
  year: number;
  today: string;
}

export function YearStats({ stays, year, today }: YearStatsProps) {
  const { fromTs, toTs } = periodRange('year', `${year - 1}-01-01`);
  const { data: prevStays } = useQuery({
    queryKey: ['stats', fromTs, toTs],
    queryFn: () => getStaysByRange(fromTs, toTs),
  });
  const stats = useMemo(
    () => (prevStays ? computeYearStats(stays, prevStays, year, today) : null),
    [stays, prevStays, year, today],
  );
  const summary = useMemo(() => (stats ? yearSummary(stats) : []), [stats]);

  // 작년 기록까지 읽은 뒤 한 번에 그린다 — 비교 카드가 나중에 끼어들며 화면이 밀리지 않게
  if (!stats) return null;
  if (stays.length === 0) {
    return (
      <p className="rounded-lg bg-white p-4 text-center text-sm text-slate-400 shadow-sm dark:bg-slate-900 dark:text-slate-500">
        이 기간의 체류 기록이 없습니다
      </p>
    );
  }

  const isCurrent = today.startsWith(String(year));
  const topVisits = stats.topPlaces[0]?.visitCount ?? 1;

  return (
    <>
      {summary.length > 0 && (
        <Card title={`${year}년 요약`}>
          <ul className="flex flex-col gap-2.5">
            {summary.map((line, i) => (
              <li key={i}>
                {line.map((part, j) =>
                  part.bold ? <b key={j}>{part.text}</b> : <span key={j}>{part.text}</span>,
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title="많이 간 곳" desc="방문 횟수 순서">
        {stats.topPlaces.length === 0 && <p className={SUB}>이름을 붙인 장소가 없습니다.</p>}
        <ol className="flex flex-col gap-2.5">
          {stats.topPlaces.map((p, i) => (
            <li key={p.key}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold">
                  {i + 1}. {p.key}{' '}
                  <span className={`font-normal ${SUB}`}>
                    {Math.round(p.durationMs / HOUR_MS).toLocaleString()}시간
                  </span>
                </span>
                <span className="whitespace-nowrap tabular-nums">
                  {p.visitCount.toLocaleString()}회
                </span>
              </div>
              <div className="mt-1 h-2 rounded-r bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-2 rounded-r ${RANK_COLORS[i]}`}
                  style={{ width: `${(p.visitCount / topVisits) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ol>
        {stats.unlabeledVisits > 0 && (
          <p className={`pt-2.5 ${SUB}`}>
            이름 없는 장소 {stats.unlabeledVisits.toLocaleString()}회는 여러 장소가 섞여 있어
            순위에서 뺐습니다.
          </p>
        )}
      </Card>

      <Card title="새로 자주 가는 곳" desc="상반기보다 하반기에 크게 늘어난 곳">
        {stats.rising.length === 0 && (
          <p className={SUB}>
            {stats.halvesReady
              ? '크게 늘어난 곳이 없습니다.'
              : '상반기와 하반기 기록이 각각 30일 이상 있으면 보여줍니다.'}
          </p>
        )}
        <ul className="divide-y divide-slate-200 dark:divide-slate-700">
          {stats.rising.map((p) => (
            <li
              key={p.key}
              className="flex items-baseline justify-between gap-2 py-2 first:pt-0 last:pb-0"
            >
              <span className="font-semibold">{p.key}</span>
              <span className="whitespace-nowrap tabular-nums">
                <span className={SUB}>{p.firstHalf}회 →</span> <b>{p.secondHalf}회</b>
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <Card
        title="발길이 끊긴 곳"
        desc={isCurrent ? '자주 갔지만 90일 넘게 안 간 곳' : '자주 갔지만 연말까지 90일 넘게 안 간 곳'}
      >
        {stats.gone.length === 0 && <p className={SUB}>발길이 끊긴 곳이 없습니다.</p>}
        <ul className="divide-y divide-slate-200 dark:divide-slate-700">
          {stats.gone.map((p) => (
            <li key={p.key} className="py-2 first:pt-0 last:pb-0">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold">{p.key}</span>
                {isCurrent && (
                  <span className="whitespace-nowrap tabular-nums">{p.daysAgo}일 전</span>
                )}
              </div>
              <p className={SUB}>
                마지막 방문 {fmtMonthDay(p.lastDate)}, {isCurrent ? '올해' : `${year}년`}{' '}
                {p.visitCount}회
              </p>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="월별 이동 거리" desc="체류한 장소 사이의 직선거리, km">
        <MonthlyDistanceChart
          year={year}
          monthlyM={stats.monthlyM}
          prevMonthlyM={stats.prevMonthlyM}
        />
        {stats.sparseMonths.length > 0 && (
          <p className={`pt-2.5 ${SUB}`}>
            {year}년 {stats.sparseMonths.map((m) => `${m.month}월은 ${m.days}일`).join(', ')}만
            기록되어 실제보다 적습니다.
          </p>
        )}
      </Card>

      <Card
        title={isCurrent ? '작년과 비교' : `${year - 1}년과 비교`}
        desc={
          stats.compare ? `두 해 모두 1월 1일~${fmtMonthDay(stats.refDate)}` : undefined
        }
      >
        {stats.compare ? (
          <CompareTable year={year} compare={stats.compare} />
        ) : (
          <p className={SUB}>두 해 모두 기록이 30일 이상 있으면 보여줍니다.</p>
        )}
      </Card>
    </>
  );
}
