import { useMemo, useState } from 'react';
import { fmtDuration } from '../../lib/date';
import { computeDayStats } from './computeDayStats';
import type { DayHistory, DayPlace, DayStatsResult, DayTotals, UsualDiff } from './computeDayStats';
import { UNLABELED } from './computeStats';
import { PlaceCalendar } from './PlaceCalendar';
import { Card, SUB } from './StatsCard';

const HOUR_MS = 3_600_000;
const PLACE_COLORS = ['bg-blue-500', 'bg-emerald-500', 'bg-amber-500', 'bg-violet-500'];
const ETC_COLOR = 'bg-slate-400';
const MOVE_COLOR = 'bg-pink-500';
const TRACK = 'bg-slate-100 dark:bg-slate-800';

const pct = (part: number, whole: number) => `${(part / whole) * 100}%`;

function HourAxis({ hours }: { hours: number[] }) {
  return (
    <div className="mt-1 flex justify-between text-[10px] text-slate-400 dark:text-slate-500">
      {hours.map((h) => (
        <span key={h}>{h}시</span>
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
      ? [{ name: '이름 없는 장소·기타', color: ETC_COLOR }]
      : []),
    ...(spans.some((s) => s.key === null) ? [{ name: '이동', color: MOVE_COLOR }] : []),
    { name: '기록 없음', color: TRACK },
  ];
  return (
    <>
      <div className={`relative h-7 overflow-hidden rounded ${TRACK}`}>
        {spans.map((s, i) => (
          <div
            key={i}
            className={`absolute inset-y-0 border-r border-white dark:border-slate-900 ${
              s.key === null ? MOVE_COLOR : colorOf(s.key)
            }`}
            style={{ left: pct(s.fromH, 24), width: pct(s.toH - s.fromH, 24) }}
          />
        ))}
      </div>
      <HourAxis hours={[0, 6, 12, 18, 24]} />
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

function PlaceRow({
  place,
  maxMs,
  color,
  date,
}: {
  place: DayPlace;
  maxMs: number;
  color: string;
  date: string;
}) {
  const [open, setOpen] = useState(false);
  const unlabeled = place.key === UNLABELED;
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="block w-full text-left"
      >
        <span className="flex items-baseline justify-between gap-2">
          <span className={`font-semibold ${unlabeled ? 'text-slate-500 dark:text-slate-400' : ''}`}>
            {place.key}
          </span>
          <span className="whitespace-nowrap text-slate-500 dark:text-slate-400">
            {fmtDuration(place.durationMs)} · {place.visitCount}회
          </span>
        </span>
        <span className={`mt-1 block h-2 rounded-r ${TRACK}`}>
          <span
            className={`block h-2 rounded-r ${color}`}
            style={{ width: pct(place.durationMs, maxMs) }}
          />
        </span>
      </button>
      {open && (
        <>
          <div className="mt-2.5 flex gap-0.5">
            {place.hours.map((ms, h) => (
              <div
                key={h}
                className="h-3.5 flex-1 rounded-[2px] bg-blue-600"
                style={{ opacity: ms === 0 ? 0.08 : 0.2 + 0.8 * Math.min(1, ms / HOUR_MS) }}
              />
            ))}
          </div>
          <HourAxis hours={[0, 6, 12, 18, 24]} />
          {!unlabeled && <PlaceCalendar label={place.key} date={date} />}
        </>
      )}
    </li>
  );
}

function UsualRow({ diff }: { diff: UsualDiff }) {
  const { key, ms, usualMs } = diff;
  return (
    <li className="py-2 first:pt-0 last:pb-0">
      <div className="flex items-baseline justify-between gap-2 font-semibold">
        <span>{key}</span>
        <span className="whitespace-nowrap">
          {fmtDuration(Math.abs(ms - usualMs))} {ms > usualMs ? '더 오래' : '더 짧게'}
        </span>
      </div>
      <div className={`relative my-2 h-2 rounded-r ${TRACK}`}>
        <div className="h-2 rounded-r bg-blue-600" style={{ width: pct(ms, 24 * HOUR_MS) }} />
        <div
          className="absolute -top-[3px] h-3.5 w-0.5 bg-slate-900 dark:bg-slate-100"
          style={{ left: pct(usualMs, 24 * HOUR_MS) }}
        />
      </div>
      <p className={SUB}>
        이날 {fmtDuration(ms)}, 평소 {fmtDuration(usualMs)}
      </p>
    </li>
  );
}

const COMPARE_ROWS: { name: string; value: (t: DayTotals) => number; format: (v: number) => string }[] =
  [
    // 표시 단위로 먼저 반올림해야 두 값의 차이와 변화 칸이 어긋나지 않는다
    {
      name: '이동 거리',
      value: (t) => Math.round(t.distanceM / 100),
      format: (v) => `${(v / 10).toFixed(1)}km`,
    },
    {
      name: '이동 시간',
      value: (t) => Math.round(t.moveMs / 60_000),
      format: (v) => fmtDuration(v * 60_000),
    },
    { name: '이동 횟수', value: (t) => t.moves, format: (v) => `${v}회` },
    { name: '들른 곳', value: (t) => t.places, format: (v) => `${v}곳` },
  ];

function CompareTable({
  cur,
  prev,
  isToday,
}: {
  cur: DayTotals;
  prev: DayTotals | null;
  isToday: boolean;
}) {
  const change = (diff: number, format: (v: number) => string) =>
    diff === 0 ? '같음' : `${diff > 0 ? '+' : '−'}${format(Math.abs(diff))}`;
  return (
    <table className="w-full text-right text-[13px] tabular-nums">
      {prev && (
        <thead className={SUB}>
          <tr>
            <th />
            <th className="pb-1.5 font-normal">{isToday ? '어제' : '전날'}</th>
            <th className="pb-1.5 font-normal">{isToday ? '오늘' : '이날'}</th>
            <th className="pb-1.5 font-normal">변화</th>
          </tr>
        </thead>
      )}
      <tbody>
        {COMPARE_ROWS.map(({ name, value, format }) => (
          <tr key={name} className="border-t border-slate-200 dark:border-slate-700">
            <th className="py-1.5 text-left font-normal">{name}</th>
            {prev && <td className="whitespace-nowrap pl-1.5">{format(value(prev))}</td>}
            <td className="whitespace-nowrap pl-1.5">{format(value(cur))}</td>
            {prev && (
              <td className="whitespace-nowrap pl-1.5 font-bold">
                {change(value(cur) - value(prev), format)}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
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
      <p className="rounded-lg bg-white p-4 text-center text-sm text-slate-400 shadow-sm dark:bg-slate-900 dark:text-slate-500">
        이 날짜의 체류 기록이 없습니다
      </p>
    );
  }

  const isToday = date === today;
  const labeled = stats.places.filter((p) => p.key !== UNLABELED);
  const colorOf = (key: string) =>
    PLACE_COLORS[labeled.findIndex((p) => p.key === key)] ?? ETC_COLOR;
  const maxMs = Math.max(1, ...stats.places.map((p) => p.durationMs));
  const prevName = isToday ? '어제와' : '전날과';

  return (
    <>
      <section className="break-keep rounded-lg bg-white p-3 text-sm text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100">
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
        {stats.cutoff && (
          <p className={`pt-2.5 ${SUB}`}>
            {stats.cutoff}까지의 기록입니다. 하루가 끝나면 달라질 수 있습니다.
          </p>
        )}
      </section>

      <Card title="하루 24시간">
        <DayBar stats={stats} colorOf={colorOf} />
      </Card>

      {stats.discoveries.length > 0 && (
        <Card title={isToday ? '오늘의 발견' : '이날의 발견'}>
          <ul className="divide-y divide-slate-200 dark:divide-slate-700">
            {stats.discoveries.map((d) => (
              <li key={`${d.kind}-${d.title}`} className="flex gap-2.5 py-2 first:pt-0 last:pb-0">
                <span className={`w-12 shrink-0 pt-0.5 ${SUB}`}>{d.kind}</span>
                <div>
                  <p className="font-semibold">{d.title}</p>
                  <p className="text-[13px] text-slate-500 dark:text-slate-400">{d.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title="머문 곳" desc="오래 머문 순서, 누르면 시간대와 방문한 날 표시">
        <ul className="flex flex-col gap-2.5">
          {stats.places.map((p) => (
            <PlaceRow key={p.key} place={p} maxMs={maxMs} color={colorOf(p.key)} date={date} />
          ))}
        </ul>
      </Card>

      {stats.usual.length > 0 && (
        <Card
          title="평소와 다르게 머문 곳"
          desc={`세로선은 최근 90일 중 간 ${stats.isWeekend ? '주말' : '평일'}의 중앙값`}
        >
          <ul className="divide-y divide-slate-200 dark:divide-slate-700">
            {stats.usual.map((u) => (
              <UsualRow key={u.key} diff={u} />
            ))}
          </ul>
        </Card>
      )}

      <Card
        title={`${prevName} 비교`}
        desc={
          !stats.prevTotals
            ? `${isToday ? '어제' : '전날'} 기록이 없어 ${isToday ? '오늘' : '이날'} 값만 보여줍니다.`
            : stats.cutoff
              ? `두 날 모두 0시~${stats.cutoff}`
              : undefined
        }
      >
        <CompareTable cur={stats.totals} prev={stats.prevTotals} isToday={isToday} />
      </Card>
    </>
  );
}
