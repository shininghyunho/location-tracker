import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { SelectionMarker } from '../../components/SelectionMarker';
import { fmtDuration, fmtMonthDayWeekday, fmtWeekday, fmtWeekdayLong } from '../../lib/date';
import { tenthRow, timeRow } from './compareRows';
import { CompareTable } from './CompareTable';
import { computeWeekStats } from './computeWeekStats';
import type { WeekDay, WeekStatsResult } from './computeWeekStats';
import type { DayHistory } from './dayHistory';
import { Card, SUB } from './StatsCard';
import { pct, TRACK } from './statsFormat';
import { SummaryCard } from './SummaryLines';
import { t } from '../../i18n';

const MOVE_COLOR = 'bg-pink-500';
const FIRST_OUT_FROM_H = 4; // 첫 외출은 새벽 4시부터 센다

function fmtClock(hour: number): string {
  const min = Math.round(hour * 60);
  return `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;
}

function HourAxis({ hours, className }: { hours: number[]; className: string }) {
  return (
    <div
      className={`mt-1 flex justify-between text-[10px] text-slate-600 dark:text-slate-400 ${className}`}
    >
      {hours.map((h) => (
        <span key={h}>{t.date.clockHour(h)}</span>
      ))}
    </div>
  );
}

function dayDetail(d: WeekDay): string {
  if (!d.recorded) return t.stats.noRecord;
  return t.week.dayDetail({
    out: fmtDuration(d.outMs),
    trips: d.moves,
    distance: t.stats.km(d.distanceM),
    places: d.places,
  });
}

interface PlaceColors {
  topPlaces: string[]; // 색을 따로 쓰는 장소
  colorOf: (key: string) => string;
  etcColor: string;
}

function WeekTimeline({ days, topPlaces, colorOf, etcColor }: { days: WeekDay[] } & PlaceColors) {
  const [selected, setSelected] = useState<number | null>(null);
  const spans = days.flatMap((d) => d.spans);
  const legend = [
    ...topPlaces.map((key) => ({ name: key, color: colorOf(key) })),
    ...(spans.some((s) => s.key !== null && !topPlaces.includes(s.key))
      ? [{ name: t.stats.unnamedAndOther, color: etcColor }]
      : []),
    ...(spans.some((s) => s.key === null) ? [{ name: t.stats.moving, color: MOVE_COLOR }] : []),
    { name: t.stats.noRecord, color: TRACK },
  ];
  return (
    <>
      <div className="relative flex flex-col gap-1">
        {days.map((d, i) => (
          <button
            key={d.date}
            type="button"
            disabled={d.isFuture}
            aria-label={fmtWeekdayLong(d.date)}
            data-selected={selected === i || undefined}
            aria-pressed={selected === i}
            onClick={() => setSelected(selected === i ? null : i)}
            className="flex items-center gap-1.5 rounded text-xs disabled:opacity-40"
          >
            <span className="w-6 shrink-0 rtl:w-12 whitespace-nowrap">{fmtWeekday(d.date)}</span>
            <span className={`relative block h-5 flex-1 overflow-hidden rounded ${TRACK}`}>
              {d.spans.map((s, j) => (
                <span
                  key={j}
                  className={`absolute inset-y-0 border-e border-white dark:border-slate-900 ${
                    s.key === null ? MOVE_COLOR : colorOf(s.key)
                  }`}
                  style={{ insetInlineStart: pct(s.fromH, 24), width: pct(s.toH - s.fromH, 24) }}
                />
              ))}
            </span>
          </button>
        ))}
        <SelectionMarker className="rounded outline outline-2 outline-slate-900 dark:outline-slate-100" />
      </div>
      <HourAxis hours={[0, 6, 12, 18, 24]} className="ps-[30px] rtl:ps-[54px]" />
      {selected !== null && (
        <p className="pt-2.5 text-[13px]">
          {t.week.dayDetailLine(fmtMonthDayWeekday(days[selected].date), dayDetail(days[selected]))}
        </p>
      )}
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

function firstOutText(d: WeekDay): string {
  if (d.firstOutH !== null) return fmtClock(d.firstOutH);
  if (d.isFuture) return '';
  if (!d.recorded) return t.stats.noRecord;
  return d.moves > 0 ? t.week.unknown : t.week.none;
}

function FirstOuts({ days }: { days: WeekDay[] }) {
  return (
    <>
      <ul className="flex flex-col gap-2 text-xs">
        {days.map((d) => (
          <li key={d.date} className="flex items-center gap-1.5">
            <span className="w-6 shrink-0 rtl:w-12 whitespace-nowrap">{fmtWeekday(d.date)}</span>
            <div className="relative h-0.5 flex-1 bg-slate-900/15 dark:bg-white/20">
              {d.firstOutH !== null && (
                <div
                  className="absolute -top-1 -ms-[5px] h-2.5 w-2.5 rounded-full bg-blue-600"
                  style={{ insetInlineStart: pct(d.firstOutH - FIRST_OUT_FROM_H, 24 - FIRST_OUT_FROM_H) }}
                />
              )}
            </div>
            <span
              className={`w-12 shrink-0 whitespace-nowrap text-end tabular-nums ${
                d.firstOutH === null ? 'text-slate-600 dark:text-slate-300' : 'font-bold'
              }`}
            >
              {firstOutText(d)}
            </span>
          </li>
        ))}
      </ul>
      <HourAxis hours={[4, 9, 14, 19, 24]} className="ps-[30px] pe-[54px] rtl:ps-[54px]" />
    </>
  );
}

function Habits({ habits }: { habits: WeekStatsResult['habits'] }) {
  return (
    <>
      <ul className="divide-y divide-slate-200 dark:divide-slate-700">
        {habits.map((h) => (
          <li key={h.key} className="py-2 first:pt-0">
            <div className="flex items-baseline justify-between gap-2 font-semibold">
              <bdi className="min-w-0 truncate">{h.key}</bdi>
              <span className="shrink-0 whitespace-nowrap">{h.status}</span>
            </div>
            <p className={SUB}>
              {t.week.habitDetail(h.usualDays, h.days)}
            </p>
            <div className="mt-2 flex items-end gap-1.5 text-center text-[10px]">
              {[...h.prevDays, h.days].map((n, i) => {
                const isThis = i === h.prevDays.length;
                return (
                  <div
                    key={i}
                    className={`flex-1 ${isThis ? 'font-bold' : 'text-slate-600 dark:text-slate-300'}`}
                  >
                    {t.stats.dayCount(n)}
                    <div
                      className={`my-0.5 rounded-t-sm ${isThis ? 'bg-blue-600' : 'bg-slate-400 dark:bg-slate-500'}`}
                      style={{ height: n > 0 ? (n / 7) * 36 : 1 }}
                    />
                    {isThis ? t.week.thisWeek : t.week.weeksAgo(h.prevDays.length - i)}
                  </div>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
      <p className={SUB}>{t.week.habitNote}</p>
    </>
  );
}

interface WeekStatsProps extends PlaceColors {
  history: DayHistory;
  week: string; // 그 주 월요일
  today: string;
  places: ReactNode; // 요약 바로 아래에 놓을 머문 곳 카드
}

export function WeekStats({ history, week, today, places, ...colors }: WeekStatsProps) {
  const stats = useMemo(() => computeWeekStats(history, week, today), [history, week, today]);
  // 기록이 없다는 안내는 머문 곳 카드가 보여준다
  if (!stats) return places;

  const { cutoff, split, compare, habits, firstOutMedianH } = stats;
  const cutText = cutoff && t.week.until(cutoff.weekday, cutoff.time);

  return (
    <>
      <SummaryCard type={stats.type} lines={stats.summary}>
        {cutText && (
          <p className={`pt-2.5 ${SUB}`}>
            {t.week.cutoff(cutText)}
          </p>
        )}
        {stats.recordedDays < stats.elapsedDays && (
          <p className={`pt-2.5 ${SUB}`}>
            {t.stats.partlyRecorded(stats.elapsedDays, stats.recordedDays)}
          </p>
        )}
      </SummaryCard>

      {places}

      <Card title={t.week.timeline} desc={t.week.timelineDesc}>
        <WeekTimeline days={stats.days} {...colors} />
      </Card>

      <Card title={t.week.split} desc={t.week.splitDesc}>
        {split ? (
          <>
            <CompareTable
              nowrapName
              heads={[t.week.weekday, t.week.weekend, t.week.difference]}
              rows={[
                timeRow(t.stats.outTime, split.weekday.outMs, split.weekend.outMs),
                tenthRow(t.stats.distance, split.weekday.distanceM / 1000, split.weekend.distanceM / 1000, t.stats.cell.km),
                tenthRow(t.stats.trips, split.weekday.moves, split.weekend.moves, t.stats.cell.times),
                tenthRow(t.stats.placesVisited, split.weekday.places, split.weekend.places, t.stats.cell.places),
              ]}
            />
            {cutText && (
              <p className={`pt-2.5 ${SUB}`}>
                {t.week.splitNote(split.weekday.days, split.weekend.days, cutText)}
              </p>
            )}
          </>
        ) : (
          <p className={SUB}>{t.week.splitEmpty}</p>
        )}
      </Card>

      <Card
        title={t.week.firstOut}
        desc={t.week.firstOutDesc(firstOutMedianH === null ? null : fmtClock(firstOutMedianH))}
      >
        <FirstOuts days={stats.days} />
      </Card>

      {habits.length > 0 && (
        <Card
          title={t.week.habits}
          desc={t.week.habitsDesc(cutText)}
        >
          <Habits habits={habits} />
        </Card>
      )}

      <Card
        title={t.week.compare}
        desc={
          compare
            ? cutText
              ? t.week.compareUntil(cutText)
              : t.week.compareDesc
            : undefined
        }
      >
        {compare ? (
          <>
            <CompareTable
              nowrapName
              heads={[t.week.average, t.week.thisWeek, t.stats.change]}
              rows={[
                tenthRow(t.stats.distance, compare.prev.distanceM / 1000, compare.cur.distanceM / 1000, t.stats.cell.km),
                tenthRow(t.stats.trips, compare.prev.moves, compare.cur.moves, t.stats.cell.times),
                timeRow(t.stats.outTime, compare.prev.outMs, compare.cur.outMs),
                tenthRow(t.week.daysOut, compare.prev.outDays, compare.cur.outDays, t.stats.cell.days),
              ]}
            />
            <p className={`pt-2.5 ${SUB}`}>
              {t.week.prevDistances(compare.prevDistancesM.map(t.stats.kmInt))}
            </p>
          </>
        ) : (
          <p className={SUB}>{t.week.compareEmpty}</p>
        )}
      </Card>
    </>
  );
}
