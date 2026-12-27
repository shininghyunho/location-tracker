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

const PLACE_COLORS = ['bg-blue-500', 'bg-emerald-500', 'bg-amber-500', 'bg-violet-500'];
const ETC_COLOR = 'bg-slate-400';
const MOVE_COLOR = 'bg-pink-500';

function HourAxis({ hours }: { hours: number[] }) {
  return (
    <div className="mt-1 flex justify-between text-[10px] text-slate-600 dark:text-slate-400">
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

function compareRows(cur: DayTotals, prev: DayTotals | null): CompareRow[] {
  const km = (t: DayTotals) => Math.round(t.distanceM / 100);
  return [
    compareRow('이동 거리', prev && km(prev), km(cur), fmtTenth('km')),
    timeRow('이동 시간', prev && prev.moveMs, cur.moveMs),
    compareRow('이동 횟수', prev && prev.moves, cur.moves, (v) => `${v}회`),
    compareRow('들른 곳', prev && prev.places, cur.places, (v) => `${v}곳`),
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
        이 날짜의 체류 기록이 없습니다
      </p>
    );
  }

  const isToday = date === today;
  const labeled = stats.places.filter((p) => p.key !== UNLABELED);
  const colorOf = (key: string) =>
    PLACE_COLORS[labeled.findIndex((p) => p.key === key)] ?? ETC_COLOR;
  const prevName = isToday ? '어제와' : '전날과';

  return (
    <>
      <SummaryCard type={stats.type} lines={stats.summary}>
        {stats.cutoff && (
          <p className={`pt-2.5 ${SUB}`}>
            {stats.cutoff}까지의 기록입니다. 하루가 끝나면 달라질 수 있습니다.
          </p>
        )}
      </SummaryCard>

      <PlaceList
        places={stats.places}
        barBy="durationMs"
        colorOf={colorOf}
        detail={(p) => <HourStrip hours={p.hours} />}
        calendarDate={date}
        empty="이 날짜의 체류 기록이 없습니다"
      />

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
                  <p className="text-[13px] text-slate-600 dark:text-slate-300">{d.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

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
        <CompareTable
          heads={stats.prevTotals && (isToday ? ['어제', '오늘', '변화'] : ['전날', '이날', '변화'])}
          rows={compareRows(stats.totals, stats.prevTotals)}
        />
      </Card>
    </>
  );
}
