import { useMemo } from 'react';
import { fmtDuration, HOUR_MS } from '../../lib/date';
import { computeDayStats } from './computeDayStats';
import type { DayStatsResult, DayTotals, UsualDiff } from './computeDayStats';
import { compareRow, fmtTenth, timeRow } from './compareRows';
import type { CompareRow } from './compareRows';
import { CompareTable } from './CompareTable';
import { UNLABELED } from './computeStats';
import type { DayHistory } from './dayHistory';
import { PlaceList } from './PlaceList';
import { Card, SUB } from './StatsCard';
import { pct, TRACK } from './statsFormat';
import { SummaryCard } from './SummaryLines';
import { t } from '../../i18n';

const PLACE_COLORS = ['bg-blue-500', 'bg-emerald-500', 'bg-amber-500', 'bg-violet-500'];
const ETC_COLOR = 'bg-slate-400';
const MOVE_COLOR = 'bg-pink-500';

function HourAxis({ hours }: { hours: number[] }) {
  return (
    <div className="mt-1 flex justify-between text-[10px] text-slate-600 dark:text-slate-400">
      {hours.map((h) => (
        <span key={h}>{t.date.clockHour(h)}</span>
      ))}
    </div>
  );
}

function DayBar({ stats, colorOf }: { stats: DayStatsResult; colorOf: (key: string) => string }) {
  const { spans, places } = stats;
  const colored = places.filter((p) => colorOf(p.key) !== ETC_COLOR);
  const legend = [
    ...colored.map((p) => ({ name: p.key, color: colorOf(p.key) })),
    ...(places.length > colored.length
      ? [{ name: t.stats.unnamedAndOther, color: ETC_COLOR }]
      : []),
    ...(spans.some((s) => s.key === null) ? [{ name: t.stats.moving, color: MOVE_COLOR }] : []),
    { name: t.stats.noRecord, color: TRACK },
  ];
  return (
    <>
      <div className={`relative h-7 overflow-hidden rounded ${TRACK}`}>
        {spans.map((s, i) => (
          <div
            key={i}
            className={`absolute inset-y-0 border-e border-white dark:border-slate-900 ${
              s.key === null ? MOVE_COLOR : colorOf(s.key)
            }`}
            style={{ insetInlineStart: pct(s.fromH, 24), width: pct(s.toH - s.fromH, 24) }}
          />
        ))}
      </div>
      <HourAxis hours={[0, 6, 12, 18, 24]} />
      <div className={`flex flex-wrap gap-x-3 gap-y-1 pt-2.5 ${SUB}`}>
        {legend.map((l) => (
          <span key={l.name} className="flex items-center gap-1">
            <span className={`h-2.5 w-2.5 rounded-sm ${l.color}`} />
            <bdi>{l.name}</bdi>
          </span>
        ))}
      </div>
    </>
  );
}

function HourStrip({ hours }: { hours: number[] }) {
  return (
    <>
      <div className="mt-2.5 flex gap-0.5">
        {hours.map((ms, h) => (
          <div
            key={h}
            className="h-3.5 flex-1 rounded-[2px] bg-blue-600"
            style={{ opacity: ms === 0 ? 0.08 : 0.2 + 0.8 * Math.min(1, ms / HOUR_MS) }}
          />
        ))}
      </div>
      <HourAxis hours={[0, 6, 12, 18, 24]} />
    </>
  );
}

function UsualRow({ diff }: { diff: UsualDiff }) {
  const { key, ms, usualMs } = diff;
  return (
    <li className="py-2 first:pt-0 last:pb-0">
      <div className="flex items-baseline justify-between gap-2 font-semibold">
        <bdi className="min-w-0 truncate">{key}</bdi>
        <span className="shrink-0 whitespace-nowrap">
          {t.day.usualDiff(fmtDuration(Math.abs(ms - usualMs)), ms > usualMs)}
        </span>
      </div>
      <div className={`relative my-2 h-2 rounded-e ${TRACK}`}>
        <div className="h-2 rounded-e bg-blue-600" style={{ width: pct(ms, 24 * HOUR_MS) }} />
        <div
          className="absolute -top-[3px] h-3.5 w-0.5 bg-slate-900 dark:bg-slate-100"
          style={{ insetInlineStart: pct(usualMs, 24 * HOUR_MS) }}
        />
      </div>
      <p className={SUB}>
        {t.day.usualDetail(fmtDuration(ms), fmtDuration(usualMs))}
      </p>
    </li>
  );
}

function compareRows(cur: DayTotals, prev: DayTotals | null): CompareRow[] {
  const km = (totals: DayTotals) => Math.round(totals.distanceM / 100);
  return [
    compareRow(t.stats.distance, prev && km(prev), km(cur), fmtTenth(t.stats.cell.km)),
    timeRow(t.stats.moveTime, prev && prev.moveMs, cur.moveMs),
    compareRow(t.stats.trips, prev && prev.moves, cur.moves, (v) => t.stats.cell.times(String(v))),
    compareRow(t.stats.placesVisited, prev && prev.places, cur.places, (v) =>
      t.stats.cell.places(String(v)),
    ),
  ];
}

interface DayStatsProps {
  history: DayHistory;
  date: string;
  today: string;
}

export function DayStats({ history, date, today }: DayStatsProps) {
  const stats = useMemo(() => computeDayStats(history, date, today), [history, date, today]);
  if (!stats) {
    return (
      <p className="glass-card rounded-[22px] p-4 text-center text-sm text-slate-600 dark:text-slate-400">
        {date === today ? t.common.noStaysYet : t.common.noStaysOnDate}
      </p>
    );
  }

  const isToday = date === today;
  const labeled = stats.places.filter((p) => p.key !== UNLABELED);
  const colorOf = (key: string) =>
    PLACE_COLORS[labeled.findIndex((p) => p.key === key)] ?? ETC_COLOR;

  return (
    <>
      <SummaryCard type={stats.type} lines={stats.summary}>
        {stats.cutoff && (
          <p className={`pt-2.5 ${SUB}`}>
            {t.day.cutoff(stats.cutoff)}
          </p>
        )}
      </SummaryCard>

      <PlaceList
        places={stats.places}
        barBy="durationMs"
        colorOf={colorOf}
        detail={(p) => <HourStrip hours={p.hours} />}
        calendarDate={() => date}
        empty={t.common.noStaysOnDate}
      />

      <Card title={t.day.timeline}>
        <DayBar stats={stats} colorOf={colorOf} />
      </Card>

      {stats.discoveries.length > 0 && (
        <Card title={isToday ? t.day.discoveriesToday : t.day.discoveries}>
          <ul className="divide-y divide-slate-200 dark:divide-slate-700">
            {stats.discoveries.map((d) => (
              <li key={`${d.kind}-${d.title}`} className="flex gap-2.5 py-2 first:pt-0 last:pb-0">
                <span className={`w-12 shrink-0 pt-0.5 ${SUB}`}>{d.kind}</span>
                <div>
                  <p className="font-semibold">
                    <bdi>{d.title}</bdi>
                  </p>
                  <p className="text-[13px] text-slate-600 dark:text-slate-300">{d.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {stats.usual.length > 0 && (
        <Card
          title={t.day.usualTitle}
          desc={t.day.usualDesc(stats.isWeekend)}
        >
          <ul className="divide-y divide-slate-200 dark:divide-slate-700">
            {stats.usual.map((u) => (
              <UsualRow key={u.key} diff={u} />
            ))}
          </ul>
        </Card>
      )}

      <Card
        title={isToday ? t.day.compareToday : t.day.comparePast}
        desc={
          !stats.prevTotals
            ? isToday
              ? t.day.noPrevToday
              : t.day.noPrevPast
            : stats.cutoff
              ? t.day.bothUntil(stats.cutoff)
              : undefined
        }
      >
        <CompareTable
          heads={
            stats.prevTotals &&
            (isToday
              ? [t.day.yesterday, t.common.today, t.stats.change]
              : [t.day.dayBefore, t.day.thisDay, t.stats.change])
          }
          rows={compareRows(stats.totals, stats.prevTotals)}
        />
      </Card>
    </>
  );
}
