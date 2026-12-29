import type { TouchEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getVisitDaysByLabel } from '../../db/labels';
import { MonthView } from '../calendar/MonthView';
import { useMonthView } from '../calendar/useMonthView';
import { periodRange } from './period';
import { todayStr } from '../../lib/date';
import { TIMELINE } from '../../lib/queryKeys';
import { longestStreak } from './attendance';
import { t } from '../../i18n';

// 통계의 '머문 곳'과 홈의 체류 카드가 함께 쓴다.
// date가 든 달부터 보여준다 — 지난 날의 일 통계나 홈에서 펼치면 그날이 든 달이 나온다
export function PlaceCalendar({ label, date }: { label: string; date?: string }) {
  const today = todayStr();
  const view = useMonthView(date ?? today, today);
  const { fromDate, toDate } = periodRange('month', view.month);

  const { data: days = [], isPending } = useQuery({
    queryKey: [TIMELINE, 'visitDays', label, view.month],
    queryFn: () => getVisitDaysByLabel(label, fromDate, toDate),
  });
  const visited = new Set(days);

  // 통계의 일·주·월·연 스와이프나 홈의 날짜 스와이프가 달력 위 제스처를 가로채지 않게 전파를 막고, 달만 넘긴다
  const guardedSwipe = {
    onTouchStart: (e: TouchEvent) => {
      e.stopPropagation();
      view.swipe.onTouchStart(e);
    },
    onTouchEnd: (e: TouchEvent) => {
      e.stopPropagation();
      view.swipe.onTouchEnd(e);
    },
  };

  const renderDay = (day: string) => (
    <div className="flex h-full items-center justify-center">
      <span
        className={`flex h-7 w-7 items-center justify-center rounded-full text-xs ${
          visited.has(day)
            ? 'bg-blue-600 font-semibold text-white'
            : day > today
              ? 'text-slate-400 dark:text-slate-500'
              : 'text-slate-600 dark:text-slate-300'
        }`}
      >
        {Number(day.slice(8, 10))}
      </span>
    </div>
  );

  return (
    <div
      className="press-free mt-3 border-t border-slate-900/10 pt-3 dark:border-white/10"
      {...guardedSwipe}
    >
      <MonthView view={view} small renderDay={renderDay} />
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
