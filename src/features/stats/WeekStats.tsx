import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { SelectionMarker } from '../../components/SelectionMarker';
import { fmtDuration } from '../../lib/date';
import type { DayHistory } from './computeDayStats';
import { computeWeekStats, WEEKDAYS } from './computeWeekStats';
import type { WeekDay, WeekStatsResult } from './computeWeekStats';
import { Card, SUB } from './StatsCard';
import { fmtMonthDay } from './yearSummary';

const MOVE_COLOR = 'bg-pink-500';
const TRACK = 'bg-slate-900/[0.07] dark:bg-white/10';
const FIRST_OUT_FROM_H = 4; // 첫 외출은 새벽 4시부터 센다

const pct = (part: number, whole: number) => `${(part / whole) * 100}%`;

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
        <span key={h}>{h}시</span>
      ))}
    </div>
  );
}

function dayDetail(d: WeekDay): string {
  if (!d.recorded) return '기록 없음';
  return `외출 ${fmtDuration(d.outMs)}, 이동 ${d.moves}번 ${(d.distanceM / 1000).toFixed(1)}km, 들른 곳 ${d.places}곳`;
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
      ? [{ name: '이름 없는 장소·기타', color: etcColor }]
      : []),
    ...(spans.some((s) => s.key === null) ? [{ name: '이동', color: MOVE_COLOR }] : []),
    { name: '기록 없음', color: TRACK },
  ];
  return (
    <>
      <div className="relative flex flex-col gap-1">
        {days.map((d, i) => (
          <button
            key={d.date}
            type="button"
            disabled={d.isFuture}
            aria-label={`${WEEKDAYS[i]}요일`}
            data-selected={selected === i || undefined}
            aria-pressed={selected === i}
            onClick={() => setSelected(selected === i ? null : i)}
            className="flex items-center gap-1.5 rounded text-xs disabled:opacity-40"
          >
            <span className="w-5 shrink-0">{WEEKDAYS[i]}</span>
            <span className={`relative block h-5 flex-1 overflow-hidden rounded ${TRACK}`}>
              {d.spans.map((s, j) => (
                <span
                  key={j}
                  className={`absolute inset-y-0 border-r border-white dark:border-slate-900 ${
                    s.key === null ? MOVE_COLOR : colorOf(s.key)
                  }`}
                  style={{ left: pct(s.fromH, 24), width: pct(s.toH - s.fromH, 24) }}
                />
              ))}
            </span>
          </button>
        ))}
        <SelectionMarker className="rounded outline outline-2 outline-slate-900 dark:outline-slate-100" />
      </div>
      <HourAxis hours={[0, 6, 12, 18, 24]} className="pl-[26px]" />
      {selected !== null && (
        <p className="pt-2.5 text-[13px]">
          {fmtMonthDay(days[selected].date)} ({WEEKDAYS[selected]}): {dayDetail(days[selected])}
        </p>
      )}
      <div className={`flex flex-wrap gap-x-3 gap-y-1 pt-2.5 ${SUB}`}>
        {legend.map((l) => (
          <span key={l.name} className="flex items-center gap-1">
            <span className={`h-2.5 w-2.5 rounded-sm ${l.color}`} />
            {l.name}
          </span>
        ))}
      </div>
    </>
  );
}

interface CompareRow {
  name: string;
  before: number;
  after: number;
  format: (v: number) => string;
}

// 표시 단위로 먼저 반올림해야 두 값의 차이와 변화 칸이 어긋나지 않는다
const tenthRow = (name: string, before: number, after: number, unit: string): CompareRow => ({
  name,
  before: Math.round(before * 10),
  after: Math.round(after * 10),
  format: (v) => `${(v / 10).toFixed(1)}${unit}`,
});
const timeRow = (name: string, beforeMs: number, afterMs: number): CompareRow => ({
  name,
  before: Math.round(beforeMs / 60_000),
  after: Math.round(afterMs / 60_000),
  format: (v) => fmtDuration(v * 60_000),
});

function CompareTable({ heads, rows }: { heads: string[]; rows: CompareRow[] }) {
  return (
    <table className="w-full text-right text-[13px] tabular-nums">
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
      <tbody>
        {rows.map(({ name, before, after, format }) => (
          <tr key={name} className="border-t border-slate-900/10 dark:border-white/10">
            <th className="whitespace-nowrap py-1.5 text-left font-normal">{name}</th>
            <td className="whitespace-nowrap pl-1.5">{format(before)}</td>
            <td className="whitespace-nowrap pl-1.5">{format(after)}</td>
            <td className="whitespace-nowrap pl-1.5 font-bold">
              {before === after
                ? '같음'
                : `${after > before ? '+' : '−'}${format(Math.abs(after - before))}`}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function firstOutText(d: WeekDay): string {
  if (d.firstOutH !== null) return fmtClock(d.firstOutH);
  if (d.isFuture) return '';
  if (!d.recorded) return '기록 없음';
  return d.moves > 0 ? '모름' : '없음';
}

function FirstOuts({ days }: { days: WeekDay[] }) {
  return (
    <>
      <ul className="flex flex-col gap-2 text-xs">
        {days.map((d, i) => (
          <li key={d.date} className="flex items-center gap-1.5">
            <span className="w-5 shrink-0">{WEEKDAYS[i]}</span>
            <div className="relative h-0.5 flex-1 bg-slate-900/15 dark:bg-white/20">
              {d.firstOutH !== null && (
                <div
                  className="absolute -top-1 -ml-[5px] h-2.5 w-2.5 rounded-full bg-blue-600"
                  style={{ left: pct(d.firstOutH - FIRST_OUT_FROM_H, 24 - FIRST_OUT_FROM_H) }}
                />
              )}
            </div>
            <span
              className={`w-12 shrink-0 whitespace-nowrap text-right tabular-nums ${
                d.firstOutH === null ? 'text-slate-600 dark:text-slate-300' : 'font-bold'
              }`}
            >
              {firstOutText(d)}
            </span>
          </li>
        ))}
      </ul>
      <HourAxis hours={[4, 9, 14, 19, 24]} className="pl-[26px] pr-[54px]" />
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
              <span>{h.key}</span>
              <span className="whitespace-nowrap">{h.status}</span>
            </div>
            <p className={SUB}>
              평소 주 {Number(h.usualDays.toFixed(1))}일, 이번 주 {h.days}일
            </p>
            <div className="mt-2 flex items-end gap-1.5 text-center text-[10px]">
              {[...h.prevDays, h.days].map((n, i) => {
                const isThis = i === h.prevDays.length;
                return (
                  <div
                    key={i}
                    className={`flex-1 ${isThis ? 'font-bold' : 'text-slate-600 dark:text-slate-300'}`}
                  >
                    {n}일
                    <div
                      className={`my-0.5 rounded-t-sm ${isThis ? 'bg-blue-600' : 'bg-slate-400 dark:bg-slate-500'}`}
                      style={{ height: n > 0 ? (n / 7) * 36 : 1 }}
                    />
                    {isThis ? '이번 주' : `${h.prevDays.length - i}주 전`}
                  </div>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
      <p className={SUB}>평소는 직전 4주의 평균입니다.</p>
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
  const cutText = cutoff && `${cutoff.weekday}요일 ${cutoff.time}까지`;

  return (
    <>
      <section className="glass-card break-keep rounded-[22px] p-4 text-sm text-slate-900 dark:text-slate-100">
        <h3 className="pb-2 text-xl font-bold">{stats.type}</h3>
        <ul className="flex flex-col gap-2">
          {stats.summary.map((line, i) => (
            <li key={i}>
              {line.map((part, j) =>
                part.bold ? <b key={j}>{part.text}</b> : <span key={j}>{part.text}</span>,
              )}
            </li>
          ))}
        </ul>
        {cutText && (
          <p className={`pt-2.5 ${SUB}`}>
            {cutText}의 기록입니다. 한 주가 끝나면 달라질 수 있습니다.
          </p>
        )}
        {stats.recordedDays < stats.elapsedDays && (
          <p className={`pt-2.5 ${SUB}`}>
            {stats.elapsedDays}일 중 {stats.recordedDays}일만 기록되어 있습니다.
          </p>
        )}
      </section>

      {places}

      <Card title="7일 시간표" desc="요일을 누르면 그날의 기록 표시">
        <WeekTimeline days={stats.days} {...colors} />
      </Card>

      <Card title="평일과 주말" desc="하루 평균, 외출 시간은 잔 곳을 떠나 있던 시간">
        {split ? (
          <>
            <CompareTable
              heads={['평일', '주말', '차이']}
              rows={[
                timeRow('외출 시간', split.weekday.outMs, split.weekend.outMs),
                tenthRow('이동 거리', split.weekday.distanceM / 1000, split.weekend.distanceM / 1000, 'km'),
                tenthRow('이동 횟수', split.weekday.moves, split.weekend.moves, '회'),
                tenthRow('들른 곳', split.weekday.places, split.weekend.places, '곳'),
              ]}
            />
            {cutText && (
              <p className={`pt-2.5 ${SUB}`}>
                평일 {split.weekday.days}일, 주말 {split.weekend.days}일의 평균이며 {cutText}의
                기록입니다.
              </p>
            )}
          </>
        ) : (
          <p className={SUB}>평일 3일 이상과 주말 기록이 있으면 보여줍니다.</p>
        )}
      </Card>

      <Card
        title="요일별 첫 외출"
        desc={`새벽 4시 이후 처음 이동을 시작한 시각${
          firstOutMedianH === null ? '' : `, 평일 중앙값 ${fmtClock(firstOutMedianH)}`
        }`}
      >
        <FirstOuts days={stats.days} />
      </Card>

      {habits.length > 0 && (
        <Card
          title="장소별 습관"
          desc={`자주 가는 곳에 한 주 동안 간 날 수${cutText ? `, 지난 주들도 ${cutText}만 계산` : ''}`}
        >
          <Habits habits={habits} />
        </Card>
      )}

      <Card
        title="최근 4주 평균과 비교"
        desc={
          compare
            ? cutText
              ? `지난 주들도 ${cutText}만 계산`
              : '이번 주 바로 앞 4주의 한 주 평균'
            : undefined
        }
      >
        {compare ? (
          <>
            <CompareTable
              heads={['4주 평균', '이번 주', '변화']}
              rows={[
                tenthRow('이동 거리', compare.prev.distanceM / 1000, compare.cur.distanceM / 1000, 'km'),
                tenthRow('이동 횟수', compare.prev.moves, compare.cur.moves, '회'),
                timeRow('외출 시간', compare.prev.outMs, compare.cur.outMs),
                tenthRow('외출한 날', compare.prev.outDays, compare.cur.outDays, '일'),
              ]}
            />
            <p className={`pt-2.5 ${SUB}`}>
              앞선 4주의 이동 거리(오래된 순):{' '}
              {compare.prevDistancesM
                .map((m) => `${Math.round(m / 1000).toLocaleString()}km`)
                .join(', ')}
            </p>
          </>
        ) : (
          <p className={SUB}>이번 주와 앞선 4주의 기록이 모두 있으면 보여줍니다.</p>
        )}
      </Card>
    </>
  );
}
