import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Stay } from '../../db/stays';
import { getStaysByRange } from '../../db/stays';
import { sign } from './compareRows';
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
import { fmtMonthDay, fmtMonthName } from '../../lib/date';
import { changePct, yearSummary } from './yearSummary';
import { fmt, t } from '../../i18n';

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

// format은 부호를 뺀 값을 받는다
const signed = (n: number, format: (v: string) => string) =>
  `${sign(n)}${format(fmt.int(Math.abs(n)))}`;

// 하루 평균은 비율로, 방문은 횟수로 변화를 보여줘서 다른 통계의 compareRow와 계산이 다르다
function compareRows({ distancePerDayM: dist, movesPerDay: moves, places }: YearCompare): CompareRow[] {
  const change = (v: { prev: number; cur: number }) => {
    const p = changePct(v);
    return p === null ? '-' : signed(p, (v) => `${v}%`);
  };
  const { cell } = t.stats;
  return [
    {
      name: t.year.dailyDistance,
      before: t.stats.km(dist.prev),
      after: t.stats.km(dist.cur),
      change: change(dist),
    },
    {
      name: t.year.dailyTrips,
      before: cell.times(fmt.fixed1(moves.prev)),
      after: cell.times(fmt.fixed1(moves.cur)),
      change: change(moves),
    },
    ...places.map((p) => ({
      name: t.year.placeVisits(p.name, p.labelCount),
      before: cell.times(fmt.int(p.prev)),
      after: cell.times(fmt.int(p.cur)),
      change: signed(p.cur - p.prev, cell.times),
    })),
  ];
}

interface YearStatsProps {
  stays: Stay[] | undefined; // 아직 못 읽었으면 undefined
  year: number;
  today: string;
}

export function YearStats({ stays, year, today }: YearStatsProps) {
  const { fromDate, toDate } = periodRange('year', `${year - 1}-01-01`);
  const { data: prevStays } = useQuery({
    queryKey: ['stats', fromDate, toDate],
    queryFn: () => getStaysByRange(fromDate, toDate),
  });
  const stats = useMemo(
    () => (stays && prevStays ? computeYearStats(stays, prevStays, year, today) : null),
    [stays, prevStays, year, today],
  );
  const heatmap = useMemo(() => {
    const range = periodRange('year', `${year}-01-01`);
    return computeStats(stays ?? [], range.fromDate, range.toDate).heatmap;
  }, [stays, year]);
  const summary = useMemo(() => (stats ? yearSummary(stats) : []), [stats]);

  // 올해와 작년 기록을 모두 읽은 뒤 한 번에 그린다 — 비교 카드가 나중에 끼어들며 화면이 밀리지 않게
  if (!stays || !stats) return null;
  const isCurrent = today.startsWith(String(year));
  if (stays.length === 0) {
    return (
      <p className="glass-card rounded-[22px] p-4 text-center text-sm text-slate-600 dark:text-slate-400">
        {isCurrent ? t.common.noStaysYet : t.common.noStaysInPeriod}
      </p>
    );
  }

  const thisYear = t.date.year(year);
  const lastYear = t.date.year(year - 1);

  return (
    <>
      {summary.length > 0 && (
        <Card title={t.year.title(thisYear)}>
          <SummaryLines lines={summary} className="gap-2.5" />
        </Card>
      )}

      <PlaceList
        places={stats.topPlaces}
        barBy="visitCount"
        colorOf={(key) => RANK_COLORS[stats.topPlaces.findIndex((p) => p.key === key)]}
        detail={(p) => <Heatmap grid={heatmap[p.key]} />}
        calendarDate={() => (isCurrent ? today : `${year}-12-01`)}
        ranked
        empty={t.year.noNamed}
        note={
          stats.unlabeledVisits > 0 && (
            <p className={`pt-2.5 ${SUB}`}>
              {t.year.unnamedNote(stats.unlabeledVisits)}
            </p>
          )
        }
      />

      <Card title={t.year.rising} desc={t.year.risingDesc}>
        {stats.rising.length === 0 && (
          <p className={SUB}>
            {stats.halvesReady
              ? t.year.risingEmpty
              : t.year.risingNotReady}
          </p>
        )}
        <ul className="divide-y divide-slate-200 dark:divide-slate-700">
          {stats.rising.map((p) => (
            <li
              key={p.key}
              className="flex items-baseline justify-between gap-2 py-2 first:pt-0 last:pb-0"
            >
              <bdi className="min-w-0 truncate font-semibold">{p.key}</bdi>
              <span className="shrink-0 whitespace-nowrap tabular-nums">
                <span className={SUB}>{t.stats.cell.times(fmt.int(p.firstHalf))} <span className="inline-block rtl:-scale-x-100">→</span></span>{' '}
                <b>{t.stats.visits(p.secondHalf)}</b>
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <Card
        title={t.year.gone}
        desc={isCurrent ? t.year.goneDescNow : t.year.goneDescPast}
      >
        {stats.gone.length === 0 && <p className={SUB}>{t.year.goneEmpty}</p>}
        <ul className="divide-y divide-slate-200 dark:divide-slate-700">
          {stats.gone.map((p) => (
            <li key={p.key} className="py-2 first:pt-0 last:pb-0">
              <div className="flex items-baseline justify-between gap-2">
                <bdi className="min-w-0 truncate font-semibold">{p.key}</bdi>
                {isCurrent && (
                  <span className="shrink-0 whitespace-nowrap tabular-nums">{t.date.daysAgo(p.daysAgo)}</span>
                )}
              </div>
              <p className={SUB}>
                {t.year.goneDetail(fmtMonthDay(p.lastDate), isCurrent ? null : thisYear, p.visitCount)}
              </p>
            </li>
          ))}
        </ul>
      </Card>

      <Card title={t.year.monthly} desc={t.year.monthlyDesc}>
        <MonthlyDistanceChart
          year={year}
          monthlyM={stats.monthlyM}
          prevMonthlyM={stats.prevMonthlyM}
        />
        {stats.sparseMonths.length > 0 && (
          <p className={`pt-2.5 ${SUB}`}>
            {t.year.sparse(
              thisYear,
              stats.sparseMonths.map((m) => ({ month: fmtMonthName(m.month - 1), days: m.days })),
            )}
          </p>
        )}
      </Card>

      <Card
        title={isCurrent ? t.year.compareNow : t.year.comparePast(lastYear)}
        desc={
          stats.compare
            ? t.year.compareDesc(fmtMonthDay(`${year}-01-01`), fmtMonthDay(stats.refDate))
            : undefined
        }
      >
        {stats.compare ? (
          <>
            <CompareTable
              heads={[lastYear, thisYear, t.stats.change]}
              rows={compareRows(stats.compare)}
            />
            <p className={`pt-2.5 ${SUB}`}>
              {t.year.compareNote(
                lastYear,
                stats.compare.prevDays,
                thisYear,
                stats.compare.curDays,
              )}
            </p>
          </>
        ) : (
          <p className={SUB}>{t.year.compareEmpty}</p>
        )}
      </Card>
    </>
  );
}
