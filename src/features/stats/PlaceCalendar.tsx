import { ChevronLeft, ChevronRight } from '../../components/icons';
import { useState } from 'react';
import type { TouchEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getVisitDaysByLabel } from '../../db/labels';
import { buildMonthGrid } from '../calendar/monthGrid';
import { periodRange, shiftPeriod, startOfPeriod } from './period';
import { fmtMonth, todayStr, weekdaysFromSun } from '../../lib/date';
import { TIMELINE } from '../../lib/queryKeys';
import { slideClass } from '../../lib/slide';
import type { SlideDir } from '../../lib/slide';
import { longestStreak } from './attendance';
import { useSwipe } from '../../lib/useSwipe';
import { t } from '../../i18n';

// 통계의 '머문 곳'과 홈의 체류 카드가 함께 쓴다.
// date가 든 달부터 보여준다 — 지난 날의 일 통계나 홈에서 펼치면 그날이 든 달이 나온다
export function PlaceCalendar({ label, date }: { label: string; date?: string }) {
  const today = todayStr();
  const [viewMonth, setViewMonth] = useState(() => startOfPeriod('month', date ?? today)); // 'YYYY-MM-01'
  // 이동 방향의 slide-in을 한 번 재생 (열릴 땐 없음)
  const [slideDir, setSlideDir] = useState<SlideDir>(null);
  const { fromDate, toDate } = periodRange('month', viewMonth);

  const { data: days = [], isPending } = useQuery({
    queryKey: [TIMELINE, 'visitDays', label, viewMonth],
    queryFn: () => getVisitDaysByLabel(label, fromDate, toDate),
  });
  const visited = new Set(days);
  const grid = buildMonthGrid(viewMonth);
  // 다음 달 첫날이 오늘보다 뒤면 미래 달 — ▶·왼쪽 스와이프 차단
  const nextDisabled = shiftPeriod('month', viewMonth, 1) > today;

  const moveMonth = (delta: number) => {
    setSlideDir(delta > 0 ? 'next' : 'prev');
    setViewMonth(shiftPeriod('month', viewMonth, delta));
  };

  // 왼쪽 스와이프 = 다음 달(미래는 차단), 오른쪽 스와이프 = 이전 달
  const swipeMonth = useSwipe(
    () => {
      if (!nextDisabled) moveMonth(1);
    },
    () => moveMonth(-1),
  );
  // 통계의 일·주·월·연 스와이프나 홈의 날짜 스와이프가 달력 위 제스처를 가로채지 않게 전파를 막고, 달만 넘긴다
  const guardedSwipe = {
    onTouchStart: (e: TouchEvent) => {
      e.stopPropagation();
      swipeMonth.onTouchStart(e);
    },
    onTouchEnd: (e: TouchEvent) => {
      e.stopPropagation();
      swipeMonth.onTouchEnd(e);
    },
  };

  return (
    <div
      className="press-free mt-3 border-t border-slate-900/10 pt-3 dark:border-white/10"
      {...guardedSwipe}
    >
      <div className="flex items-center justify-between pb-2">
        <button
          type="button"
          onClick={() => moveMonth(-1)}
          aria-label={t.common.prevMonth}
          className="px-3 py-2 text-slate-900 dark:text-slate-100"
        >
          <ChevronLeft />
        </button>
        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {fmtMonth(viewMonth)}
        </span>
        <button
          type="button"
          onClick={() => moveMonth(1)}
          disabled={nextDisabled}
          aria-label={t.common.nextMonth}
          className="px-3 py-2 text-slate-900 disabled:opacity-35 dark:text-slate-100"
        >
          <ChevronRight />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 pb-1 text-center text-[10px] text-slate-600 dark:text-slate-400">
        {weekdaysFromSun().map((w) => (
          <div key={w}>{w}</div>
        ))}
      </div>
      <div className="overflow-x-hidden">
        {/* key={viewMonth}로 remount → 달이 바뀔 때마다 이동 방향의 slide-in이 한 번 재생된다 */}
        <div
          key={viewMonth}
          className={`grid grid-cols-7 gap-1 text-center ${slideClass(slideDir)}`}
        >
          {grid.cells.map((cell, i) => {
            if (cell === null) return <div key={`b${i}`} className="h-8" />;
            const isFuture = cell > today;
            const went = visited.has(cell);
            return (
              <div key={cell} className="flex h-8 items-center justify-center">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs ${
                    went
                      ? 'bg-blue-600 font-semibold text-white'
                      : isFuture
                        ? 'text-slate-400 dark:text-slate-500'
                        : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {Number(cell.slice(8, 10))}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <p className="pt-2 text-center text-xs text-slate-600 dark:text-slate-300">
        {/* 읽는 동안에는 줄 높이만 지켜 화면이 밀리지 않게 한다 */}
        {isPending
          ? '\u00a0'
          : days.length === 0
            ? t.placeCalendar.none
            : t.placeCalendar.summary(days.length, longestStreak(days))}
      </p>
    </div>
  );
}
