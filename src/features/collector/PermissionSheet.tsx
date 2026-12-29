import { BottomSheet } from '../../components/BottomSheet';

interface PermissionSheetProps {
  onConfirm: () => void; // '동의하고 계속' — 부모가 실제 권한 요청+수집 시작 처리
  onClose: () => void;
}

// 위치 권한을 묻기 전에 항상 띄우는 사전 고지(구글 플레이 필수, docs/04).
// '위치 데이터', '앱이 닫혀 있거나 사용 중이 아닐 때', 사용하는 기능 목록은 심사 기준이라 빼지 않는다.
// 동의 버튼을 눌러야만 진행한다 — 배경 탭과 뒤로가기는 동의가 아니다.
export function PermissionSheet({ onConfirm, onClose }: PermissionSheetProps) {
  return (
    <BottomSheet onClose={onClose}>
      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
        앱을 쓰지 않을 때도 위치를 기록할까요?
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        위치트래커는{' '}
        <b className="text-slate-900 dark:text-slate-100">
          앱이 닫혀 있거나 사용 중이 아닐 때도 위치 데이터를 수집
        </b>
        해 아래 기능에 사용해요.
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
        <li>하루 이동 경로를 지도에 표시</li>
        <li>머문 곳과 시간을 타임라인에 자동 기록</li>
        <li>장소별 머문 시간 통계</li>
        <li>홈 화면 위젯에 지금 장소와 이전 장소 표시</li>
      </ul>
      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        약 1분마다 위치와 시각을 이 폰에 저장하고, 개발자에게 보내지 않아요. 홈 위쪽의 수집 상태에서 언제든
        끌 수 있어요.
      </p>
      <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
        지도를 볼 때는 보고 있는 지역이 OpenStreetMap에, 주변 장소 추천을 누르면 그 장소의 좌표가 카카오에
        전달돼요.
      </p>
      <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
        동의하면 위치 권한을 물어요. 앱을 닫아도 기록하려면 <b>‘항상 허용’</b>을 골라 주세요.
      </p>
      <div className="mt-5 flex gap-2">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 glass-button glass-press rounded-full py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
        >
          동의 안 함
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="flex-1 rounded-full bg-blue-600 py-2.5 text-sm font-semibold text-white"
        >
          동의하고 계속
        </button>
      </div>
    </BottomSheet>
  );
}
