import type { LocationPermission } from './collectorPlugin';
import { t } from '../../i18n';

interface PermissionNoticeProps {
  isCollecting: boolean;
  permStatus: LocationPermission | null;
  onRequest: () => void;
}

// 권한 미흡 안내 — 수집 안 켜진 상태에서 '앱 사용 중만'/'거부'면 승격을 유도
export function PermissionNotice({ isCollecting, permStatus, onRequest }: PermissionNoticeProps) {
  const insufficient = permStatus === 'whenInUse' || permStatus === 'denied';
  if (isCollecting || !insufficient) return null;
  return (
    <div className="rounded-[18px] bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">
      <p>
        {permStatus === 'whenInUse'
          ? t.permission.whenInUseNotice
          : t.permission.deniedNotice}
      </p>
      <button
        type="button"
        onClick={onRequest}
        className="mt-2 min-h-[44px] rounded-full bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white dark:bg-amber-400 dark:text-amber-950"
      >
        {t.permission.requestAgain}
      </button>
      <p className="mt-1.5 text-[13px] text-amber-800 dark:text-amber-200">
        {t.permission.manual}
      </p>
    </div>
  );
}
