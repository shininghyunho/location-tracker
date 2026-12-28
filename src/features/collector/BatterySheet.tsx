import { BottomSheet } from '../../components/BottomSheet';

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
        기록이 끊기지 않게 해 주세요
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        안드로이드는 배터리를 아끼려고 쓰지 않는 앱을 멈출 수 있어요. 그러면 앱을 다시 열 때까지 이동이
        기록되지 않을 수 있어요. 다음 창에서 <b>‘허용’ 또는 ‘확인’</b>을 누르면 멈춘 기록을 자동으로 다시
        시작할 수 있어요.
      </p>
      <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
        수집은 이미 켜졌어요. 나중에 하려면 홈 위쪽의 ‘수집 중’을 눌러 설정할 수 있어요.
      </p>
      <div className="mt-5 flex gap-2">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 glass-button glass-press rounded-full py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
        >
          나중에
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="flex-1 rounded-full bg-blue-600 py-2.5 text-sm font-semibold text-white"
        >
          계속
        </button>
      </div>
    </BottomSheet>
  );
}
