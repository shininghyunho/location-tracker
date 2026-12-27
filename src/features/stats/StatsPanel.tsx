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
import { WeekStats } from './WeekStats';
import { YearStats } from './YearStats';
import { useSwipe } from '../../lib/useSwipe';
import { ChevronLeft, ChevronRight } from '../../components/icons';

const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'];
const UNIT_LABELS: Record<PeriodUnit, string> = { day: '일', week: '주', month: '월', year: '연' };

// 랭킹 상위 4곳은 고정 색, 나머지는 회색 '기타'(설계 §2)
const PLACE_COLORS = ['bg-blue-500', 'bg-emerald-500', 'bg-amber-500', 'bg-violet-500'];
const ETC_COLOR = 'bg-slate-400';

function Heatmap({ grid }: { grid: number[][] }) {
  const maxCell = Math.max(1, ...grid.flat());
  return (
    <div className="mt-2 flex flex-col gap-0.5">
      {grid.map((row, w) => (
        <div key={WEEKDAYS[w]} className="flex items-center gap-0.5">
          <span className="w-4 text-[10px] text-slate-600 dark:text-slate-400">{WEEKDAYS[w]}</span>
          {row.map((ms, h) => (
            <div
              key={h}
              className="h-3 flex-1 rounded-[2px] bg-blue-600"
              style={{ opacity: ms === 0 ? 0.08 : 0.2 + 0.8 * (ms / maxCell) }}
            />
          ))}
        </div>
      ))}
      <div className="flex justify-between pl-4 text-[10px] text-slate-600 dark:text-slate-400">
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
  const { data: yearStays = [] } = useQuery({
    queryKey: ['stats', fromTs, toTs],
    queryFn: () => getStaysByRange(fromTs, toTs),
    enabled: unit === 'year',
  });
  // 일·주·월 통계는 평소·처음 간 곳처럼 과거 전체가 필요하다. 기간을 넘겨도 다시 읽지 않게 여기서 한 번만 읽는다
  const historyToTs = dayStartTs(addDaysStr(today, 1));
  const { data: allStays } = useQuery({
    queryKey: ['stats', '', historyToTs],
    queryFn: () => getStaysByRange('', historyToTs),
    enabled: unit !== 'year',
  });
  const history = useMemo(() => (allStays ? buildDayHistory(allStays) : null), [allStays]);
  const stats = useMemo(
    () =>
      computeStats(
        (allStays ?? []).filter((s) => s.end_ts >= fromTs && s.start_ts < toTs),
        fromTs,
        toTs,
      ),
    [allStays, fromTs, toTs],
  );

  // 색은 라벨된 장소에만 — 이름 없는 장소(합산 묶음)는 회색·'기타' 취급.
  // 주는 시간표와 색을 같이 쓰므로 시간표에서 넓게 보이는, 오래 머문 곳부터 색을 준다
  const labeled = stats.places.filter((p) => p.key !== UNLABELED);
  if (unit === 'week') labeled.sort((a, b) => b.durationMs - a.durationMs);
  const topVisits = stats.places.reduce((max, p) => Math.max(max, p.visitCount), 1);
  const colorOf = (key: string) => {
    if (key === UNLABELED) return ETC_COLOR;
    const idx = labeled.findIndex((p) => p.key === key);
    return idx >= 0 && idx < PLACE_COLORS.length ? PLACE_COLORS[idx] : ETC_COLOR;
  };

  return (
    <div className="fixed inset-0 z-[1100] glass-page flex flex-col p-4">
      <header className="flex items-center gap-3 pb-3 pt-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="뒤로"
          className="glass glass-press flex h-10 w-10 items-center justify-center rounded-full text-slate-900 dark:text-slate-100"
        >
          <ChevronLeft />
        </button>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">통계</h2>
      </header>

      <div className="flex items-center justify-between rounded-full p-1 glass">
        <div className="flex gap-0.5">
          {(['day', 'week', 'month', 'year'] as const).map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => changeUnit(u)}
              className={`rounded-full px-2 py-2 text-sm font-semibold ${
                unit === u ? 'bg-blue-600 text-white' : 'text-slate-900 dark:text-slate-100'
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
            aria-label="이전 기간"
            className="px-1 py-2.5 text-slate-900 dark:text-slate-100"
          >
            <ChevronLeft />
          </button>
          <span className="whitespace-nowrap text-[13px] font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {periodLabel(unit, anchor)}
          </span>
          <button
            type="button"
            onClick={() => moveBy(1)}
            disabled={isCurrentPeriod(unit, anchor, today)}
            aria-label="다음 기간"
            className="px-1 py-2.5 text-slate-900 disabled:opacity-35 dark:text-slate-100"
          >
            <ChevronRight />
          </button>
        </div>
      </div>

      <div {...swipePeriod} className="mt-3 flex flex-col overflow-x-hidden overflow-y-auto pb-4">
        {/* key로 remount → 기간이 바뀔 때마다 이동 방향의 slide-in이 한 번 재생된다 */}
        <div key={`${unit}-${anchor}`} className={`flex flex-col gap-3 ${slideClass(slideDir)}`}>
          {unit === 'day' ? (
            history && <DayStats history={history} date={anchor} today={today} />
          ) : unit === 'year' ? (
            <YearStats stays={yearStays} year={Number(anchor.slice(0, 4))} today={today} />
          ) : !history ? null : (
            // 주·월은 이력까지 읽은 뒤 한 번에 그린다 — 위쪽 카드가 나중에 끼어들며 화면이 밀리지 않게
            <>
              {unit === 'month' ? (
                <MonthStats history={history} month={anchor} today={today} />
              ) : (
                <WeekStats
                  history={history}
                  week={anchor}
                  today={today}
                  topPlaces={labeled.slice(0, PLACE_COLORS.length).map((p) => p.key)}
                  colorOf={colorOf}
                  etcColor={ETC_COLOR}
                />
              )}
              <section className="glass-card rounded-[22px] p-4">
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
                              ? 'text-slate-600 dark:text-slate-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {p.key}
                        </span>
                        <span className="text-slate-600 dark:text-slate-300">
                          {fmtDuration(p.durationMs)} · {p.visitCount}회
                        </span>
                      </div>
                      <div className="mt-1 h-2 rounded bg-slate-900/[0.07] dark:bg-white/10">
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
                    <li className="p-4 text-center text-sm text-slate-600 dark:text-slate-400">
                      이 기간의 체류 기록이 없습니다
                    </li>
                  )}
                </ul>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
