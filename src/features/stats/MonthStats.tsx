import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { SelectionMarker } from '../../components/SelectionMarker';
import { dayNo, fmtMonthDay, fmtMonthDayWeekday, weekdaysFromSun } from '../../lib/date';
import { buildMonthGrid } from '../calendar/monthGrid';
import { compareRow, fmtTenth, tenth, tenthRow } from './compareRows';
import type { CompareRow } from './compareRows';
import { CompareTable } from './CompareTable';
import { computeMonthStats } from './computeMonthStats';
import type { MonthCompare, MonthDay, MonthStatsResult } from './computeMonthStats';
import { placeName, UNLABELED } from './computeStats';
import type { DayHistory } from './dayHistory';
import { Card, SUB } from './StatsCard';
import { pct, TRACK } from './statsFormat';
import { SummaryCard } from './SummaryLines';
import { t } from '../../i18n';

const LIST = 'divide-y divide-slate-200 dark:divide-slate-700';
const ITEM = 'py-2 first:pt-0 last:pb-0';
const ROW = 'flex items-baseline justify-between gap-2';
const NO_RECORD = 'border border-dashed border-slate-400 dark:border-slate-500';

// 날짜 숫자가 칸 위에 놓여서 배경마다 읽히는 글자색을 짝지어 둔다
const SLEEP_COLORS = [
  'bg-blue-600 text-white',
  'bg-emerald-400 text-slate-900',
  'bg-amber-400 text-slate-900',
  'bg-violet-600 text-white',
  'bg-pink-400 text-slate-900',
];
const ETC_COLOR = 'bg-slate-400 text-slate-900';

function dayDetail(d: MonthDay): string {
  const monthDay = fmtMonthDay(d.date);
  if (!d.recorded) return t.month.dayNoRecord(monthDay);
  return t.month.dayDetail(
    monthDay,
    d.sleep ? t.month.sleptAt(placeName(d.sleep)) : t.month.noSleep,
    d.moves > 0 ? t.month.trips(d.moves, t.stats.km(d.distanceM)) : t.month.noTrips,
  );
}

function SleepCalendar({ stats, month }: { stats: MonthStatsResult; month: string }) {
  const [selected, setSelected] = useState<string | null>(null);
  const colorOf = (key: string) =>
    key === UNLABELED ? ETC_COLOR : (SLEEP_COLORS[stats.sleepOrder.indexOf(key)] ?? ETC_COLOR);
  const byDate = new Map(stats.days.map((d) => [d.date, d]));
  const missing = stats.days.filter((d) => !d.isFuture && d.sleep === null).length;
  const picked = selected === null ? undefined : byDate.get(selected);
  return (
    <>
      <div className="relative grid grid-cols-7 gap-[3px] text-center">
        {weekdaysFromSun().map((w) => (
          <span key={w} className="text-[10px] text-slate-600 dark:text-slate-300">
            {w}
          </span>
        ))}
        {buildMonthGrid(month).map((date, i) => {
          const day = date === null ? undefined : byDate.get(date);
          if (!day) return <span key={`b${i}`} />;
          let look = `${NO_RECORD} text-slate-600 dark:text-slate-300`;
          if (day.isFuture) look = 'text-slate-400 dark:text-slate-500';
          else if (day.sleep !== null) look = colorOf(day.sleep);
          return (
            <button
              key={day.date}
              type="button"
              disabled={day.isFuture}
              aria-label={t.month.dayLabel(
                dayNo(day.date),
                day.isFuture
                  ? t.month.future
                  : day.sleep === null
                    ? t.stats.noRecord
                    : placeName(day.sleep),
              )}
              data-selected={selected === day.date || undefined}
              aria-pressed={selected === day.date}
              onClick={() => setSelected(selected === day.date ? null : day.date)}
              className={`h-[34px] rounded-[5px] text-xs tabular-nums ${look}`}
            >
              {dayNo(day.date)}
            </button>
          );
        })}
        <SelectionMarker className="rounded-[5px] outline outline-2 outline-offset-1 outline-slate-900 dark:outline-slate-100" />
      </div>
      {picked && (
        <p className="pt-2.5 text-[13px]">
          {dayDetail(picked)}
        </p>
      )}
      <div className={`flex flex-wrap gap-x-3 gap-y-1 pt-2.5 ${SUB}`}>
        {stats.sleeps.map((s) => (
          <span key={s.key} className="flex items-center gap-1">
            <span className={`h-2.5 w-2.5 rounded-sm ${colorOf(s.key)}`} />
            {t.month.nights(placeName(s.key), s.nights)}
          </span>
        ))}
        {missing > 0 && (
          <span className="flex items-center gap-1">
            <span className={`h-2.5 w-2.5 rounded-sm ${NO_RECORD}`} />
            {t.month.missing(missing)}
          </span>
        )}
      </div>
    </>
  );
}

function compareRows({ cur, prev, places }: MonthCompare): CompareRow[] {
  const { cell } = t.stats;
  return [
    tenthRow(t.month.dailyDistance, prev.distanceM / 1000, cur.distanceM / 1000, cell.km),
    tenthRow(t.month.dailyTrips, prev.moves, cur.moves, cell.times),
    tenthRow(t.month.dailyPlaces, prev.places, cur.places, cell.places),
    compareRow(
      t.month.outRatio,
      Math.round(prev.outRatio * 100),
      Math.round(cur.outRatio * 100),
      (v) => `${v}%`,
      (v) => cell.percentPoint(String(v)),
    ),
    ...places.map((p) =>
      compareRow(
        p.key,
        tenth(p.prev),
        tenth(p.cur),
        fmtTenth(cell.daysPerWeek),
        fmtTenth(cell.days),
      ),
    ),
  ];
}

interface MonthStatsProps {
  history: DayHistory;
  month: string; // 'YYYY-MM-01'
  today: string;
  places: ReactNode; // 요약 바로 아래에 놓을 머문 곳 카드
}

export function MonthStats({ history, month, today, places }: MonthStatsProps) {
  const stats = useMemo(() => computeMonthStats(history, month, today), [history, month, today]);
  // 기록이 없다는 안내는 머문 곳 카드가 보여준다
  if (!stats) return places;

  const { keyDays, routes, regulars, streaks, newPlaces, newUnnamed, compare } = stats;
  const isCurrent = month.slice(0, 7) === today.slice(0, 7);
  const unnamedTotal = newUnnamed.reduce((sum, d) => sum + d.count, 0);
  const unnamedTop = [...newUnnamed].sort((a, b) => b.count - a.count).slice(0, 3);

  return (
    <>
      <SummaryCard type={stats.type} lines={stats.summary}>
        {isCurrent && (
          <p className={`pt-2.5 ${SUB}`}>
            {t.month.cutoff(fmtMonthDay(today))}
          </p>
        )}
        {stats.recordedDays < stats.elapsedDays && (
          <p className={`pt-2.5 ${SUB}`}>
            {t.stats.partlyRecorded(stats.elapsedDays, stats.recordedDays)}
          </p>
        )}
      </SummaryCard>

      {places}

      <Card title={t.month.sleep} desc={t.month.sleepDesc}>
        <SleepCalendar stats={stats} month={month} />
      </Card>

      {keyDays.length > 0 && (
        <Card title={t.month.keyDays}>
          <ul className={LIST}>
            {keyDays.map((d) => (
              <li key={d.date} className={ITEM}>
                <div className={`${ROW} font-semibold`}>
                  <span>{fmtMonthDayWeekday(d.date)}</span>
                  <span className="whitespace-nowrap">{d.value}</span>
                </div>
                <p className={SUB}>{d.reason}</p>
                {(d.labels.length > 0 || d.unnamed > 0) && (
                  <p className={SUB}>
                    {[
                      ...d.labels,
                      ...(d.unnamed > 0 ? [t.month.unnamedCount(d.unnamed)] : []),
                    ].join(', ')}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title={t.month.routes} desc={t.month.routesDesc}>
        {routes.length === 0 && <p className={SUB}>{t.month.routesEmpty}</p>}
        <ul className={LIST}>
          {routes.map((r) => (
            <li key={`${r.from}-${r.to}`} className={ITEM}>
              <div className={ROW}>
                <span className="min-w-0 truncate">
                  <bdi>{r.from}</bdi> ↔ <bdi>{r.to}</bdi>
                </span>
                <b className="shrink-0 whitespace-nowrap">{t.stats.cell.times(String(r.count))}</b>
              </div>
              <div className={`mt-2 h-2 rounded-e ${TRACK}`}>
                <div
                  className="h-2 rounded-e bg-blue-600"
                  style={{ width: pct(r.count, routes[0].count) }}
                />
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Card title={t.month.regulars} desc={t.month.regularsDesc}>
        {regulars === null && (
          <p className={SUB}>
            {stats.elapsedDays < 10
              ? t.month.regularsEarly
              : t.month.regularsSparse}
          </p>
        )}
        {regulars?.length === 0 && <p className={SUB}>{t.month.regularsEmpty}</p>}
        <ul className={LIST}>
          {regulars?.map((p) => (
            <li key={p.key} className={ITEM}>
              <div className={`${ROW} font-semibold`}>
                <bdi className="min-w-0 truncate">{p.key}</bdi>
                <span className="shrink-0 whitespace-nowrap">{t.month.everyDays(p.gapDays)}</span>
              </div>
              <div
                role="img"
                aria-label={t.month.visitedDays(p.dates.map(dayNo))}
                className="my-1.5 flex gap-0.5"
              >
                {stats.days.map((d) => (
                  <div
                    key={d.date}
                    className={`h-2.5 flex-1 rounded-[2px] ${
                      p.dates.includes(d.date) ? 'bg-blue-600' : TRACK
                    }`}
                  />
                ))}
              </div>
              <p className={SUB}>
                {t.month.regularDetail(p.dates.length, p.maxGapDays, p.prevGapDays)}
              </p>
            </li>
          ))}
        </ul>
      </Card>

      {streaks.length > 0 && (
        <Card title={t.month.streaks} desc={t.month.streaksDesc}>
          <ul className={LIST}>
            {streaks.map((s) => (
              <li key={s.name} className={ITEM}>
                <div className={ROW}>
                  <span className="min-w-0 truncate">{s.name}</span>
                  <b className="shrink-0 whitespace-nowrap">{t.month.inARow(s.days)}</b>
                </div>
                <p className={SUB}>
                  {t.month.streakRange(fmtMonthDay(s.from), fmtMonthDay(s.to), dayNo(s.to))}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {newPlaces && (
        <Card title={t.month.newPlaces}>
          {newPlaces.length === 0 && unnamedTotal === 0 && (
            <p className={SUB}>{t.month.newPlacesEmpty}</p>
          )}
          <ul className={LIST}>
            {newPlaces.map((p) => (
              <li key={p.key} className={ITEM}>
                <div className={`${ROW} font-semibold`}>
                  <bdi className="min-w-0 truncate">{p.key}</bdi>
                  <span className="shrink-0 whitespace-nowrap">{t.stats.visits(p.visitCount)}</span>
                </div>
                <p className={SUB}>{t.month.firstVisit(fmtMonthDayWeekday(p.date))}</p>
              </li>
            ))}
            {unnamedTotal > 0 && (
              <li className={ITEM}>
                <div className={ROW}>
                  <span>{t.unnamedPlace}</span>
                  <b className="whitespace-nowrap">{t.stats.placeCount(unnamedTotal)}</b>
                </div>
                <p className={SUB}>
                  {t.month.unnamedByDay(
                    unnamedTop.map((d) => ({
                      day: dayNo(d.date),
                      monthDay: fmtMonthDay(d.date),
                      count: d.count,
                    })),
                    newUnnamed.length > unnamedTop.length,
                  )}
                </p>
              </li>
            )}
          </ul>
        </Card>
      )}

      <Card
        title={t.month.compare}
        desc={
          compare
            ? t.month.compareDesc(compare.prev.recordedDays, compare.cur.recordedDays)
            : undefined
        }
      >
        {compare ? (
          <CompareTable heads={[t.month.lastMonth, t.month.thisMonth, t.stats.change]} rows={compareRows(compare)} />
        ) : (
          <p className={SUB}>{t.month.compareEmpty}</p>
        )}
      </Card>
    </>
  );
}
