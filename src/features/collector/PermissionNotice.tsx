import { AuthorizationStatus } from '@transistorsoft/background-geolocation-types';

interface PermissionNoticeProps {
  isCollecting: boolean;
  permStatus: AuthorizationStatus | null;
  onRequest: () => void;
}

// 권한 미흡 안내 — 수집 안 켜진 상태에서 '앱 사용 중만'/'거부'면 승격을 유도
export function PermissionNotice({ isCollecting, permStatus, onRequest }: PermissionNoticeProps) {
  const insufficient =
    permStatus === AuthorizationStatus.WhenInUse ||
    permStatus === AuthorizationStatus.Denied ||
    permStatus === AuthorizationStatus.Restricted;
  if (isCollecting || !insufficient) return null;
  return (
    <div className="rounded-[18px] bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">
      <p>
        {permStatus === AuthorizationStatus.WhenInUse
          ? '‘앱 사용 중에만 허용’ 상태예요. 앱이 꺼지면 기록이 끊깁니다.'
          : '위치 권한이 꺼져 있어 기록할 수 없어요.'}
      </p>
      <button
        type="button"
        onClick={onRequest}
        className="mt-2 rounded-full bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white"
      >
        권한 다시 요청
      </button>
      <p className="mt-1.5 text-xs text-amber-600 dark:text-amber-400">
        창이 안 뜨면 설정 &gt; 앱 &gt; 위치트래커 &gt; 권한 &gt; 위치에서 ‘항상 허용’으로 바꿔주세요.
      </p>
    </div>
  );
}
