import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Stay } from '../../db/stays';
import { getStaysByRange } from '../../db/stays';
import type { CompareRow } from './compareRows';
import { CompareTable } from './CompareTable';
import { computeStats } from './computeStats';
import { computeYearStats } from './computeYearStats';
import type { YearCompare } from './computeYearStats';
import { MonthlyDistanceChart } from './MonthlyDistanceChart';
import { periodRange } from './period';
import { Heatmap, PlaceList } from './PlaceList';
import { Card, SUB } from './StatsCard';
import { SummaryLines } from './SummaryLines';
import { changePct, fmtMonthDay, yearSummary } from './yearSummary';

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

const signed = (n: number, unit: string) =>
  `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toLocaleString()}${unit}`;

// 하루 평균은 비율로, 방문은 횟수로 변화를 보여줘서 다른 통계의 compareRow와 계산이 다르다
function compareRows({ distancePerDayM: dist, movesPerDay: moves, places }: YearCompare): CompareRow[] {
  const change = (v: { prev: number; cur: number }) => {
    const p = changePct(v);
    return p === null ? '-' : signed(p, '%');
  };
  return [
    {
      name: '하루 평균 이동 거리',
      before: `${(dist.prev / 1000).toFixed(1)}km`,
      after: `${(dist.cur / 1000).toFixed(1)}km`,
      change: change(dist),
    },
    {
      name: '하루 평균 이동 횟수',
      before: `${moves.prev.toFixed(1)}회`,
      after: `${moves.cur.toFixed(1)}회`,
      change: change(moves),
    },
    ...places.map((p) => ({
      name: `${p.name} 방문${p.labelCount > 1 ? ` (${p.labelCount}곳 합계)` : ''}`,
      before: `${p.prev.toLocaleString()}회`,
      after: `${p.cur.toLocaleString()}회`,
      change: signed(p.cur - p.prev, '회'),
    })),
  ];
}

interface YearStatsProps {
  stays: Stay[] | undefined; // 아직 못 읽었으면 undefined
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
    () => (stays && prevStays ? computeYearStats(stays, prevStays, year, today) : null),
    [stays, prevStays, year, today],
  );
  const heatmap = useMemo(() => {
    const range = periodRange('year', `${year}-01-01`);
    return computeStats(stays ?? [], range.fromTs, range.toTs).heatmap;
  }, [stays, year]);
  const summary = useMemo(() => (stats ? yearSummary(stats) : []), [stats]);

  // 올해와 작년 기록을 모두 읽은 뒤 한 번에 그린다 — 비교 카드가 나중에 끼어들며 화면이 밀리지 않게
  if (!stays || !stats) return null;
  if (stays.length === 0) {
    return (
      <p className="glass-card rounded-[22px] p-4 text-center text-sm text-slate-600 dark:text-slate-400">
        이 기간의 체류 기록이 없습니다
      </p>
    );
  }

  const isCurrent = today.startsWith(String(year));

  return (
    <>
      {summary.length > 0 && (
        <Card title={`${year}년 요약`}>
          <SummaryLines lines={summary} className="gap-2.5" />
        </Card>
      )}

      <PlaceList
        places={stats.topPlaces}
        barBy="visitCount"
        colorOf={(key) => RANK_COLORS[stats.topPlaces.findIndex((p) => p.key === key)]}
        detail={(p) => <Heatmap grid={heatmap[p.key]} />}
        calendarDate={isCurrent ? today : `${year}-12-01`}
        ranked
        empty="이름을 붙인 장소가 없습니다."
        note={
          stats.unlabeledVisits > 0 && (
            <p className={`pt-2.5 ${SUB}`}>
              이름 없는 장소 {stats.unlabeledVisits.toLocaleString()}회는 여러 장소가 섞여 있어
              순위에서 뺐습니다.
            </p>
          )
        }
      />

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
          <>
            <CompareTable
              heads={[`${year - 1}년`, `${year}년`, '변화']}
              rows={compareRows(stats.compare)}
            />
            <p className={`pt-2.5 ${SUB}`}>
              하루 평균은 기록이 있는 날({year - 1}년 {stats.compare.prevDays}일, {year}년{' '}
              {stats.compare.curDays}일)로 나눴습니다. 이름을 붙이지 않은 방문은 장소별 횟수에 들어가지
              않습니다.
            </p>
          </>
        ) : (
          <p className={SUB}>두 해 모두 기록이 30일 이상 있으면 보여줍니다.</p>
        )}
      </Card>
    </>
  );
}
