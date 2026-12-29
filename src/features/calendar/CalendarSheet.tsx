import { BottomSheet } from '../../components/BottomSheet';
import { MonthView } from './MonthView';
import { useMonthView } from './useMonthView';
import { t } from '../../i18n';

interface CalendarSheetProps {
  value: string; // 현재 선택 날짜 YYYY-MM-DD
  today: string;
  dataDays: Set<string>; // 기록 있는 날
  onPick: (date: string) => void; // 부모가 점프+닫기 처리
  onClose: () => void;
}

export function CalendarSheet({ value, today, dataDays, onPick, onClose }: CalendarSheetProps) {
  const view = useMonthView(value, today);

  const renderDay = (date: string) => {
    const isFuture = date > today;
    const isSelected = date === value;
    return (
      <button
        type="button"
        disabled={isFuture}
        onClick={() => onPick(date)}
        className={`relative flex h-full w-full items-center justify-center rounded-[14px] text-sm ${
          isSelected
            ? 'bg-blue-600 font-semibold text-white'
            : isFuture
              ? 'text-slate-400 dark:text-slate-500'
              : 'glass-press text-slate-800 dark:text-slate-200'
        }`}
      >
        {Number(date.slice(8, 10))}
        {dataDays.has(date) && !isSelected && (
          <span className="absolute bottom-1 h-1 w-1 rounded-full bg-blue-500" />
        )}
      </button>
    );
  };

  return (
    <BottomSheet onClose={onClose} compact>
      <MonthView view={view} gridSwipe renderDay={renderDay} />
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
