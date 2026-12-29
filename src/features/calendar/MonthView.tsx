import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from '../../components/icons';
import { fmtMonth, weekdaysFromSun } from '../../lib/date';
import { slideClass } from '../../lib/slide';
import { buildMonthGrid } from './monthGrid';
import type { useMonthView } from './useMonthView';
import { t } from '../../i18n';

interface MonthViewProps {
  view: ReturnType<typeof useMonthView>;
  small?: boolean; // 카드 안에 넣는 작은 달력
  gridSwipe?: boolean; // 요일과 날짜 위에서만 스와이프를 받는다. 더 넓게 받으려면 부모가 view.swipe를 단다
  renderDay: (date: string) => ReactNode; // key는 여기서 붙인다
}

// 달 이동 버튼, 요일 줄, 날짜 칸 배치. 날짜 하나의 모양은 부모가 정한다
export function MonthView({ view, small, gridSwipe, renderDay }: MonthViewProps) {
  const { month, slideDir, nextDisabled, move, swipe } = view;
  return (
    <>
      <div className={`flex items-center justify-between ${small ? 'pb-2' : 'pb-3'}`}>
        <button
          type="button"
          onClick={() => move(-1)}
          aria-label={t.common.prevMonth}
          className="px-3 py-2 text-slate-900 dark:text-slate-100"
        >
          <ChevronLeft />
        </button>
        <span
          className={`${small ? 'text-sm font-semibold' : 'text-base font-bold'} text-slate-900 dark:text-slate-100`}
        >
          {fmtMonth(month)}
        </span>
        <button
          type="button"
          onClick={() => move(1)}
          disabled={nextDisabled}
          aria-label={t.common.nextMonth}
          className="px-3 py-2 text-slate-900 disabled:opacity-35 dark:text-slate-100"
        >
          <ChevronRight />
        </button>
      </div>
      <div {...(gridSwipe ? swipe : {})} className="overflow-x-hidden">
        <div
          className={`grid grid-cols-7 gap-1 pb-1 text-center ${small ? 'text-[10px]' : 'text-xs'} text-slate-600 dark:text-slate-400`}
        >
          {weekdaysFromSun().map((w) => (
            <div key={w} className={small ? undefined : 'py-1'}>
              {w}
            </div>
          ))}
        </div>
        {/* key={month}로 remount → 달이 바뀔 때마다 이동 방향의 slide-in이 한 번 재생된다 */}
        <div key={month} className={`grid grid-cols-7 gap-1 text-center ${slideClass(slideDir)}`}>
          {buildMonthGrid(month).map((date, i) => (
            // 빈 칸도 날짜 칸과 같은 높이를 차지해야 6행 높이가 유지된다 — 안 그러면 빈 행이 찌부러진다
            <div key={date ?? `b${i}`} className={small ? 'h-8' : 'h-10'}>
              {date && renderDay(date)}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
