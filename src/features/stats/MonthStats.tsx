import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { SelectionMarker } from '../../components/SelectionMarker';
import { toDate } from '../../lib/date';
import { buildMonthGrid } from '../calendar/monthGrid';
import type { DayHistory } from './computeDayStats';
import { computeMonthStats } from './computeMonthStats';
import type { MonthCompare, MonthDay, MonthStatsResult } from './computeMonthStats';
import { UNLABELED } from './computeStats';
import { Card, SUB } from './StatsCard';
import { fmtMonthDay } from './yearSummary';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const TRACK = 'bg-slate-900/[0.07] dark:bg-white/10';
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

const fmtDay = (date: string) => `${fmtMonthDay(date)} (${WEEKDAYS[toDate(date).getDay()]})`;
const dayNo = (date: string) => Number(date.slice(8, 10));
const fmtGap = (days: number) => `${Number(days.toFixed(1))}일`;

function dayDetail(d: MonthDay): string {
  if (!d.recorded) return '기록 없음';
  const sleep = d.sleep ? `${d.sleep}에서 잠` : '잔 곳 기록 없음';
  const move = d.moves > 0 ? `${d.moves}번 이동, ${(d.distanceM / 1000).toFixed(1)}km` : '이동 없음';
  return `${sleep}, ${move}`;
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
        {WEEKDAYS.map((w) => (
          <span key={w} className="text-[10px] text-slate-600 dark:text-slate-300">
            {w}
          </span>
        ))}
        {buildMonthGrid(month).cells.map((date, i) => {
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
              aria-label={`${dayNo(day.date)}일 ${day.isFuture ? '아직 오지 않은 날' : (day.sleep ?? '기록 없음')}`}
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
          {fmtMonthDay(picked.date)}: {dayDetail(picked)}
        </p>
      )}
      <div className={`flex flex-wrap gap-x-3 gap-y-1 pt-2.5 ${SUB}`}>
        {stats.sleeps.map((s) => (
          <span key={s.key} className="flex items-center gap-1">
            <span className={`h-2.5 w-2.5 rounded-sm ${colorOf(s.key)}`} />
            {s.key} {s.nights}일
          </span>
        ))}
        {missing > 0 && (
          <span className="flex items-center gap-1">
            <span className={`h-2.5 w-2.5 rounded-sm ${NO_RECORD}`} />
            기록 없음 {missing}일
          </span>
        )}
      </div>
    </>
  );
}

interface CompareRow {
  name: string;
  prev: number;
  cur: number;
  format: (v: number) => string;
  diffFormat?: (v: number) => string; // 변화 칸의 단위가 다를 때만
}

function CompareTable({ compare }: { compare: MonthCompare }) {
  const { cur, prev, places } = compare;
  // 표시 단위로 먼저 반올림해야 두 값의 차이와 변화 칸이 어긋나지 않는다
  const tenth = (v: number) => Math.round(v * 10);
  const fmt = (unit: string) => (v: number) => `${(v / 10).toFixed(1)}${unit}`;
  const rows: CompareRow[] = [
    {
      name: '하루 이동 거리',
      prev: tenth(prev.distanceM / 1000),
      cur: tenth(cur.distanceM / 1000),
      format: fmt('km'),
    },
    { name: '하루 이동 횟수', prev: tenth(prev.moves), cur: tenth(cur.moves), format: fmt('회') },
    { name: '하루 들른 곳', prev: tenth(prev.places), cur: tenth(cur.places), format: fmt('곳') },
    {
      name: '외출한 날 비율',
      prev: Math.round(prev.outRatio * 100),
      cur: Math.round(cur.outRatio * 100),
      format: (v: number) => `${v}%`,
      diffFormat: (v: number) => `${v}%p`,
    },
    ...places.map((p) => ({
      name: p.key,
      prev: tenth(p.prev),
      cur: tenth(p.cur),
      format: (v: number) => `주 ${(v / 10).toFixed(1)}일`,
      diffFormat: fmt('일'),
    })),
  ];
  return (
    <table className="w-full text-right text-[13px] tabular-nums">
      <thead className={SUB}>
        <tr>
          <th />
          <th className="pb-1.5 font-normal">지난달</th>
          <th className="pb-1.5 font-normal">이 달</th>
          <th className="pb-1.5 font-normal">변화</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ name, prev: a, cur: b, format, diffFormat }) => {
          const fmtDiff = diffFormat ?? format;
          return (
            <tr key={name} className="border-t border-slate-900/10 dark:border-white/10">
              <th className="py-1.5 text-left font-normal">{name}</th>
              <td className="whitespace-nowrap pl-1.5">{format(a)}</td>
              <td className="whitespace-nowrap pl-1.5">{format(b)}</td>
              <td className="whitespace-nowrap pl-1.5 font-bold">
                {a === b ? '같음' : `${b > a ? '+' : '−'}${fmtDiff(Math.abs(b - a))}`}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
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
        {isCurrent && (
          <p className={`pt-2.5 ${SUB}`}>
            {fmtMonthDay(today)}까지의 기록입니다. 달이 끝나면 달라질 수 있습니다.
          </p>
        )}
        {stats.recordedDays < stats.elapsedDays && (
          <p className={`pt-2.5 ${SUB}`}>
            {stats.elapsedDays}일 중 {stats.recordedDays}일만 기록되어 있습니다.
          </p>
        )}
      </section>

      {places}

      <Card title="잔 곳" desc="새벽 4시에 머문 곳, 날짜를 누르면 그날의 기록 표시">
        <SleepCalendar stats={stats} month={month} />
      </Card>

      {keyDays.length > 0 && (
        <Card title="이 달의 주요 날">
          <ul className={LIST}>
            {keyDays.map((d) => (
              <li key={d.date} className={ITEM}>
                <div className={`${ROW} font-semibold`}>
                  <span>{fmtDay(d.date)}</span>
                  <span className="whitespace-nowrap">{d.value}</span>
                </div>
                <p className={SUB}>{d.reason}</p>
                {(d.labels.length > 0 || d.unnamed > 0) && (
                  <p className={SUB}>
                    {[...d.labels, ...(d.unnamed > 0 ? [`${UNLABELED} ${d.unnamed}곳`] : [])].join(
                      ', ',
                    )}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title="자주 오간 길" desc="두 방향을 합친 횟수, 3회 이상">
        {routes.length === 0 && <p className={SUB}>3회 이상 오간 길이 없습니다.</p>}
        <ul className={LIST}>
          {routes.map((r) => (
            <li key={`${r.from}-${r.to}`} className={ITEM}>
              <div className={ROW}>
                <span>
                  {r.from} ↔ {r.to}
                </span>
                <b className="whitespace-nowrap">{r.count}회</b>
              </div>
              <div className={`mt-2 h-2 rounded-r ${TRACK}`}>
                <div
                  className="h-2 rounded-r bg-blue-600"
                  style={{ width: `${(r.count / routes[0].count) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="얼마나 자주 갔나" desc="4일 이상 간 곳, 칸 하나가 하루">
        {regulars === null && (
          <p className={SUB}>
            {stats.elapsedDays < 10
              ? '10일이 지나면 보여줍니다.'
              : '기록이 빠진 날이 많아 계산하지 않았습니다.'}
          </p>
        )}
        {regulars?.length === 0 && <p className={SUB}>4일 이상 간 곳이 없습니다.</p>}
        <ul className={LIST}>
          {regulars?.map((p) => (
            <li key={p.key} className={ITEM}>
              <div className={`${ROW} font-semibold`}>
                <span>{p.key}</span>
                <span className="whitespace-nowrap">평균 {fmtGap(p.gapDays)}에 한 번</span>
              </div>
              <div
                role="img"
                aria-label={`간 날 ${p.dates.map(dayNo).join(', ')}일`}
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
                {p.dates.length}일 방문, 가장 길게 쉰 간격 {p.maxGapDays}일
                {p.prevGapDays !== null && `, 지난달 평균 ${fmtGap(p.prevGapDays)}`}
              </p>
            </li>
          ))}
        </ul>
      </Card>

      {streaks.length > 0 && (
        <Card title="가장 길게 이어진 기록" desc="이 달 안에서만 셈">
          <ul className={LIST}>
            {streaks.map((s) => (
              <li key={s.name} className={ITEM}>
                <div className={ROW}>
                  <span>{s.name}</span>
                  <b className="whitespace-nowrap">{s.days}일 연속</b>
                </div>
                <p className={SUB}>
                  {fmtMonthDay(s.from)}~{dayNo(s.to)}일
                </p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {newPlaces && (
        <Card title="새로 간 곳">
          {newPlaces.length === 0 && unnamedTotal === 0 && (
            <p className={SUB}>새로 간 곳이 없습니다.</p>
          )}
          <ul className={LIST}>
            {newPlaces.map((p) => (
              <li key={p.key} className={ITEM}>
                <div className={`${ROW} font-semibold`}>
                  <span>{p.key}</span>
                  <span className="whitespace-nowrap">{p.visitCount}회</span>
                </div>
                <p className={SUB}>{fmtDay(p.date)}에 처음 방문</p>
              </li>
            ))}
            {unnamedTotal > 0 && (
              <li className={ITEM}>
                <div className={ROW}>
                  <span>{UNLABELED}</span>
                  <b className="whitespace-nowrap">{unnamedTotal}곳</b>
                </div>
                <p className={SUB}>
                  {unnamedTop.map((d) => `${dayNo(d.date)}일 ${d.count}곳`).join(', ')}
                  {newUnnamed.length > unnamedTop.length && ' 등'}
                </p>
              </li>
            )}
          </ul>
        </Card>
      )}

      <Card
        title="지난달과 비교"
        desc={
          compare
            ? `기록이 있는 날의 평균 (지난달 ${compare.prev.recordedDays}일, 이 달 ${compare.cur.recordedDays}일)`
            : undefined
        }
      >
        {compare ? (
          <CompareTable compare={compare} />
        ) : (
          <p className={SUB}>두 달 모두 기록이 10일 이상 있으면 보여줍니다.</p>
        )}
      </Card>
    </>
  );
}
