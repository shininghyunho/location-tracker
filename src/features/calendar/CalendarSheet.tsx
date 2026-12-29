import { useState } from 'react';
import { BottomSheet } from '../../components/BottomSheet';
import { ChevronLeft, ChevronRight } from '../../components/icons';
import { fmtMonth, weekdaysFromSun } from '../../lib/date';
import { slideClass } from '../../lib/slide';
import type { SlideDir } from '../../lib/slide';
import { useSwipe } from '../../lib/useSwipe';
import { shiftPeriod, startOfPeriod } from '../stats/period';
import { buildMonthGrid } from './monthGrid';
import { t } from '../../i18n';

interface CalendarSheetProps {
  value: string; // 현재 선택 날짜 YYYY-MM-DD
  today: string;
  dataDays: Set<string>; // 기록 있는 날
  onPick: (date: string) => void; // 부모가 점프+닫기 처리
  onClose: () => void;
}

export function CalendarSheet({ value, today, dataDays, onPick, onClose }: CalendarSheetProps) {
  const [viewMonth, setViewMonth] = useState(startOfPeriod('month', value)); // 'YYYY-MM-01'
  // 메인 화면과 동일하게 이동 방향의 slide-in을 한 번 재생 (열릴 땐 없음)
  const [slideDir, setSlideDir] = useState<SlideDir>(null);
  const grid = buildMonthGrid(viewMonth);
  // 다음 달 첫날이 오늘보다 뒤면 미래 달 — ▶ 비활성
  const nextDisabled = shiftPeriod('month', viewMonth, 1) > today;

  const moveMonth = (delta: number) => {
    setSlideDir(delta > 0 ? 'next' : 'prev');
    setViewMonth(shiftPeriod('month', viewMonth, delta));
  };

  // 왼쪽 스와이프 = 다음 달(미래는 ▶ 버튼과 동일하게 차단), 오른쪽 스와이프 = 이전 달
  const swipeMonth = useSwipe(
    () => {
      if (!nextDisabled) moveMonth(1);
    },
    () => moveMonth(-1),
  );

  return (
    <BottomSheet onClose={onClose} compact>
      <div className="flex items-center justify-between pb-3">
        <button
          type="button"
          onClick={() => moveMonth(-1)}
          aria-label={t.common.prevMonth}
          className="px-3 py-2 text-slate-900 dark:text-slate-100"
        >
          <ChevronLeft />
        </button>
        <span className="text-base font-bold text-slate-900 dark:text-slate-100">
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
      <div {...swipeMonth} className="overflow-x-hidden">
        <div className="grid grid-cols-7 gap-1 pb-1 text-center text-xs text-slate-600 dark:text-slate-400">
          {weekdaysFromSun().map((w) => (
            <div key={w} className="py-1">
              {w}
            </div>
          ))}
        </div>
        {/* key={viewMonth}로 remount → 달이 바뀔 때마다 이동 방향의 slide-in이 한 번 재생된다 */}
        <div
          key={viewMonth}
          className={`grid grid-cols-7 gap-1 text-center ${slideClass(slideDir)}`}
        >
          {grid.cells.map((cell, i) => {
            // 빈 셀도 날짜 셀과 같은 높이를 차지해야 6행 높이가 유지된다 — 안 그러면 빈 행이 찌부러진다
            if (cell === null) return <div key={`b${i}`} className="h-10" />;
            const isFuture = cell > today;
            const isSelected = cell === value;
            const hasData = dataDays.has(cell);
            return (
              <button
                key={cell}
                type="button"
                disabled={isFuture}
                onClick={() => onPick(cell)}
                className={`relative flex h-10 items-center justify-center rounded-[14px] text-sm ${
                  isSelected
                    ? 'bg-blue-600 font-semibold text-white'
                    : isFuture
                      ? 'text-slate-400 dark:text-slate-500'
                      : 'glass-press text-slate-800 dark:text-slate-200'
                }`}
              >
                {Number(cell.slice(8, 10))}
                {hasData && !isSelected && (
                  <span className="absolute bottom-1 h-1 w-1 rounded-full bg-blue-500" />
                )}
              </button>
            );
          })}
        </div>
      </div>
      <button
        type="button"
        onClick={() => onPick(today)}
        className="mt-4 w-full glass-button glass-press rounded-full py-3 text-sm font-semibold text-slate-700 dark:text-slate-200"
      >
        {t.common.today}
      </button>
    </BottomSheet>
  );
}
