import { BottomSheet } from '../../components/BottomSheet';
import { RichText } from '../../components/RichText';
import { t } from '../../i18n';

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
        {t.permission.title}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <RichText parts={t.permission.intro} boldClass="text-slate-900 dark:text-slate-100" />
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
        {t.permission.uses.map((use) => (
          <li key={use}>{use}</li>
        ))}
      </ul>
      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        {t.permission.storage}
      </p>
      <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
        {t.permission.thirdParty}
      </p>
      <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
        <RichText parts={t.permission.next} />
      </p>
      <div className="mt-5 flex gap-2">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 glass-button glass-press rounded-full py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
        >
          {t.permission.decline}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="flex-1 rounded-full bg-blue-600 py-2.5 text-sm font-semibold text-white"
        >
          {t.permission.accept}
        </button>
      </div>
    </BottomSheet>
  );
}
