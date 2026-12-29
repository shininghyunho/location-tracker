import { BottomSheet } from '../../components/BottomSheet';
import { RichText } from '../../components/RichText';
import { t } from '../../i18n';

interface BatterySheetProps {
  onConfirm: () => void; // '계속' — 부모가 OS 요청 창을 띄운다
  onClose: () => void;
}

// OS의 배터리 최적화 제외 요청 창을 띄우기 전에 이유를 먼저 설명한다.
// OS 창의 버튼 이름은 폰마다 다르다(삼성은 '확인').
// 수집은 이미 켜진 뒤라 '나중에'를 눌러도 꺼지지 않는다.
export function BatterySheet({ onConfirm, onClose }: BatterySheetProps) {
  return (
    <BottomSheet onClose={onClose}>
      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
        {t.battery.title}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <RichText parts={t.battery.body} />
      </p>
      <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
        {t.battery.note}
      </p>
      <div className="mt-5 flex gap-2">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 glass-button glass-press rounded-full py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
        >
          {t.common.later}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="flex-1 rounded-full bg-blue-600 py-2.5 text-sm font-semibold text-white"
        >
          {t.battery.continue}
        </button>
      </div>
    </BottomSheet>
  );
}
