import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getStaysByRange } from '../../db/stays';
import {
  isCurrentPeriod,
  periodLabel,
  periodRange,
  shiftPeriod,
  startOfPeriod,
} from './period';
import type { PeriodUnit } from './period';
import { addDaysStr, dayStartTs, fmtDuration, todayStr } from '../../lib/date';
import { slideClass } from '../../lib/slide';
import type { SlideDir } from '../../lib/slide';
import { computeStats, UNLABELED } from './computeStats';
import { buildDayHistory } from './computeDayStats';
import { DayStats } from './DayStats';
import { MonthStats } from './MonthStats';
import { PlaceCalendar } from './PlaceCalendar';
import { YearStats } from './YearStats';
import { useSwipe } from '../../lib/useSwipe';

const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'];
const UNIT_LABELS: Record<PeriodUnit, string> = { day: '일', week: '주', month: '월', year: '연' };

// 랭킹 상위 4곳은 고정 색, 나머지는 회색 '기타'(설계 §2)
const PLACE_COLORS = ['bg-blue-500', 'bg-emerald-500', 'bg-amber-500', 'bg-violet-500'];
const ETC_COLOR = 'bg-slate-300';

function Heatmap({ grid }: { grid: number[][] }) {
  const maxCell = Math.max(1, ...grid.flat());
  return (
    <div className="mt-2 flex flex-col gap-0.5">
      {grid.map((row, w) => (
        <div key={WEEKDAYS[w]} className="flex items-center gap-0.5">
          <span className="w-4 text-[10px] text-slate-400 dark:text-slate-500">{WEEKDAYS[w]}</span>
          {row.map((ms, h) => (
            <div
              key={h}
              className="h-3 flex-1 rounded-[2px] bg-blue-600"
              style={{ opacity: ms === 0 ? 0.08 : 0.2 + 0.8 * (ms / maxCell) }}
            />
          ))}
        </div>
      ))}
      <div className="flex justify-between pl-4 text-[10px] text-slate-400 dark:text-slate-500">
        <span>0시</span>
        <span>6시</span>
        <span>12시</span>
        <span>18시</span>
        <span>24시</span>
      </div>
    </div>
  );
}

export function StatsPanel({ onClose }: { onClose: () => void }) {
  const today = todayStr();
  const [unit, setUnit] = useState<PeriodUnit>('week');
  const [anchor, setAnchor] = useState(() => startOfPeriod('week', today));
  const [expanded, setExpanded] = useState<string | null>(null);
  // 메인 화면과 동일하게 이동 방향의 slide-in을 한 번 재생 — 단위 토글은 방향 없음(null)
  const [slideDir, setSlideDir] = useState<SlideDir>(null);

  // 단위를 바꾸면 오늘이 든 기간으로 초기화 — 주↔월 앵커는 서로 호환되지 않는다
  const changeUnit = (u: PeriodUnit) => {
    setUnit(u);
    setAnchor(startOfPeriod(u, today));
    setExpanded(null);
    setSlideDir(null);
  };
  const moveBy = (delta: number) => {
    setSlideDir(delta > 0 ? 'next' : 'prev');
    setAnchor(shiftPeriod(unit, anchor, delta));
    setExpanded(null);
  };

  // 왼쪽 스와이프 = 다음 기간(미래는 ▶ 버튼과 동일하게 차단), 오른쪽 스와이프 = 이전 기간
  const swipePeriod = useSwipe(
    () => {
      if (!isCurrentPeriod(unit, anchor, today)) moveBy(1);
    },
    () => moveBy(-1),
  );

  const { fromTs, toTs } = periodRange(unit, anchor);
  const { data: stays = [] } = useQuery({
    queryKey: ['stats', fromTs, toTs],
    queryFn: () => getStaysByRange(fromTs, toTs),
    enabled: unit !== 'day',
  });
  // 일·월 통계는 처음 간 곳처럼 과거 전체가 필요하다. 기간을 넘겨도 다시 읽지 않게 여기서 한 번만 읽는다
  const historyToTs = dayStartTs(addDaysStr(today, 1));
  const { data: allStays } = useQuery({
    queryKey: ['stats', '', historyToTs],
    queryFn: () => getStaysByRange('', historyToTs),
    enabled: unit === 'day' || unit === 'month',
  });
  const history = useMemo(() => (allStays ? buildDayHistory(allStays) : null), [allStays]);
  const stats = useMemo(() => computeStats(stays, fromTs, toTs), [stays, fromTs, toTs]);

  // 색·요일 상위 자리는 라벨된 장소에만 — 이름 없는 장소(합산 묶음)는 회색·'기타' 취급
  const labeled = stats.places.filter((p) => p.key !== UNLABELED);
  const topVisits = stats.places.reduce((max, p) => Math.max(max, p.visitCount), 1);
  const colorOf = (key: string) => {
    if (key === UNLABELED) return ETC_COLOR;
    const idx = labeled.findIndex((p) => p.key === key);
    return idx >= 0 && idx < PLACE_COLORS.length ? PLACE_COLORS[idx] : ETC_COLOR;
  };

  // 요일 스택: 상위 장소는 각자 색 구간, 그 외는 '기타'로 합산(설계 §2)
  const weekdayBars = useMemo(() => {
    const tops = stats.places
      .filter((p) => p.key !== UNLABELED)
      .slice(0, PLACE_COLORS.length)
      .map((p) => p.key);
    return Array.from({ length: 7 }, (_, w) => {
      const segs = tops
        .map((key) => ({ key, ms: stats.weekdayByPlace[key]?.[w] ?? 0 }))
        .filter((seg) => seg.ms > 0);
      const etc = stats.places
        .filter((p) => !tops.includes(p.key))
        .reduce((sum, p) => sum + (stats.weekdayByPlace[p.key]?.[w] ?? 0), 0);
      if (etc > 0) segs.push({ key: '기타', ms: etc });
      return { segs, total: segs.reduce((sum, seg) => sum + seg.ms, 0) };
    });
  }, [stats]);
  const maxWeekday = Math.max(1, ...weekdayBars.map((b) => b.total));

  return (
    <div className="fixed inset-0 z-[1100] flex flex-col bg-slate-50 p-4 dark:bg-slate-950">
      <header className="flex items-center gap-2 pb-3 pt-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="뒤로"
          className="rounded-md px-2 py-1 text-xl text-slate-600 dark:text-slate-300"
        >
          ←
        </button>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">통계</h2>
      </header>

      <div className="flex items-center justify-between rounded-lg bg-white p-2 shadow-sm dark:bg-slate-900">
        <div className="flex gap-1">
          {(['day', 'week', 'month', 'year'] as const).map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => changeUnit(u)}
              className={`rounded-md px-2 py-1 text-sm font-semibold ${
                unit === u ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {UNIT_LABELS[u]}
            </button>
          ))}
        </div>
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => moveBy(-1)}
            className="px-2 py-1 text-lg text-slate-600 dark:text-slate-300"
          >
            ◀
          </button>
          <span className="whitespace-nowrap text-[13px] font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {periodLabel(unit, anchor)}
          </span>
          <button
            type="button"
            onClick={() => moveBy(1)}
            disabled={isCurrentPeriod(unit, anchor, today)}
            className="px-2 py-1 text-lg text-slate-600 disabled:text-slate-300 dark:text-slate-300 dark:disabled:text-slate-600"
          >
            ▶
          </button>
        </div>
      </div>

      <div {...swipePeriod} className="mt-3 flex flex-col overflow-x-hidden overflow-y-auto pb-4">
        {/* key로 remount → 기간이 바뀔 때마다 이동 방향의 slide-in이 한 번 재생된다 */}
        <div key={`${unit}-${anchor}`} className={`flex flex-col gap-3 ${slideClass(slideDir)}`}>
          {unit === 'day' ? (
            history && <DayStats history={history} date={anchor} today={today} />
          ) : unit === 'year' ? (
            <YearStats stays={stays} year={Number(anchor.slice(0, 4))} today={today} />
          ) : unit === 'month' && !history ? null : (
            // 월은 이력까지 읽은 뒤 한 번에 그린다 — 위쪽 카드가 나중에 끼어들며 화면이 밀리지 않게
            <>
              {unit === 'month' && history && (
                <MonthStats history={history} month={anchor} today={today} />
              )}
              <section className="rounded-lg bg-white p-3 shadow-sm dark:bg-slate-900">
                <h3 className="pb-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                  장소 랭킹
                </h3>
                <ul className="flex flex-col gap-2">
                  {stats.places.map((p) => (
                    <li key={p.key} onClick={() => setExpanded(expanded === p.key ? null : p.key)}>
                      <div className="flex items-baseline justify-between text-sm">
                        <span
                          className={`font-semibold ${
                            p.key === UNLABELED
                              ? 'text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {p.key}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {fmtDuration(p.durationMs)} · {p.visitCount}회
                        </span>
                      </div>
                      <div className="mt-1 h-2 rounded bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-2 rounded ${colorOf(p.key)}`}
                          style={{ width: `${(p.visitCount / topVisits) * 100}%` }}
                        />
                      </div>
                      {expanded === p.key && (
                        <>
                          <Heatmap grid={stats.heatmap[p.key]} />
                          {p.key !== UNLABELED && (
                            <PlaceCalendar
                              label={p.key}
                              date={unit === 'month' ? anchor : undefined}
                            />
                          )}
                        </>
                      )}
                    </li>
                  ))}
                  {stats.places.length === 0 && (
                    <li className="p-4 text-center text-sm text-slate-400 dark:text-slate-500">
                      이 기간의 체류 기록이 없습니다
                    </li>
                  )}
                </ul>
              </section>

              {unit === 'week' && (
                <>
                  <section className="rounded-lg bg-white p-3 shadow-sm dark:bg-slate-900">
                    <h3 className="pb-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                      요일별 체류
                    </h3>
                    <div className="flex h-28 items-end gap-2">
                      {weekdayBars.map((bar, w) => (
                        <div key={WEEKDAYS[w]} className="flex flex-1 flex-col items-center gap-1 self-end">
                          <div
                            className="flex w-full flex-col-reverse overflow-hidden rounded-sm"
                            style={{ height: `${(bar.total / maxWeekday) * 96}px` }}
                          >
                            {bar.segs.map((seg) => (
                              <div
                                key={seg.key}
                                className={colorOf(seg.key)}
                                style={{ height: `${(seg.ms / bar.total) * 100}%` }}
                              />
                            ))}
                          </div>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500">
                            {WEEKDAYS[w]}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-2 text-[10px] text-slate-500 dark:text-slate-400">
                      {labeled.slice(0, PLACE_COLORS.length).map((p) => (
                        <span key={p.key} className="flex items-center gap-1">
                          <span className={`h-2 w-2 rounded-sm ${colorOf(p.key)}`} />
                          {p.key}
                        </span>
                      ))}
                      {stats.places.length > Math.min(labeled.length, PLACE_COLORS.length) && (
                        <span className="flex items-center gap-1">
                          <span className={`h-2 w-2 rounded-sm ${ETC_COLOR}`} />
                          기타
                        </span>
                      )}
                    </div>
                  </section>

                  <section className="rounded-lg bg-white p-3 text-sm text-slate-700 shadow-sm dark:bg-slate-900 dark:text-slate-300">
                    <h3 className="pb-1 text-sm font-bold text-slate-900 dark:text-slate-100">이동</h3>
                    {stats.move.count > 0 ? (
                      <p>
                        {stats.move.count}회 · {fmtDuration(stats.move.totalMs)} ·{' '}
                        {(stats.move.distanceM / 1000).toFixed(1)}km(직선)
                      </p>
                    ) : (
                      <p className="text-slate-400 dark:text-slate-500">이 기간의 이동 기록이 없습니다</p>
                    )}
                  </section>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
