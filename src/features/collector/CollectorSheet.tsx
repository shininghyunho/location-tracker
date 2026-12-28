import { useState } from 'react';
import { BottomSheet } from '../../components/BottomSheet';
import type { LocationPermission } from './collectorPlugin';

interface CollectorSheetProps {
  isCollecting: boolean;
  permStatus: LocationPermission | null;
  batteryExempt: boolean | null; // null = 아직 못 읽은 상태
  totalPoints: number;
  onStart: () => void; // 부모가 권한 상태에 따라 사전 모달(U9) 또는 즉시 시작을 결정
  onStop: () => void;
  onBattery: () => void;
  onClose: () => void;
}

// null = 아직 못 읽은 상태(웹, 네이티브 초기화 전)
function permLabel(status: LocationPermission | null): string {
  switch (status) {
    case 'always':
      return '항상 허용';
    case 'whenInUse':
      return '앱 사용 중만 허용';
    case 'denied':
      return '거부됨';
    default:
      return '미확인';
  }
}

// 헤더 상태 pill 탭 시 뜨는 수집 상태 시트. 시작/중지를 홈 화면에서 여기로 옮겨
// 오탭으로 수집이 꺼지는(=기록에 구멍 나는) 사고를 막는다 — 중지는 확인 단계를 한 번 더 거친다.
export function CollectorSheet({
  isCollecting,
  permStatus,
  batteryExempt,
  totalPoints,
  onStart,
  onStop,
  onBattery,
  onClose,
}: CollectorSheetProps) {
  const [confirmStop, setConfirmStop] = useState(false);
  return (
    <BottomSheet onClose={onClose}>
      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">수집 상태</h2>
      <dl className="mt-3 space-y-1.5 text-sm">
        <div className="flex justify-between">
          <dt className="text-slate-600 dark:text-slate-300">상태</dt>
          <dd
            className={
              isCollecting
                ? 'font-semibold text-emerald-700 dark:text-emerald-300'
                : 'font-semibold text-slate-600 dark:text-slate-300'
            }
          >
            {isCollecting ? '켜짐 · 1분 간격' : '꺼짐'}
          </dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-slate-600 dark:text-slate-300">위치 권한</dt>
          <dd className="text-slate-700 dark:text-slate-300">{permLabel(permStatus)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-slate-600 dark:text-slate-300">누적 위치</dt>
          <dd className="text-slate-700 dark:text-slate-300">
            {totalPoints.toLocaleString()} points
          </dd>
        </div>
      </dl>
      {isCollecting && batteryExempt === false && (
        <div className="mt-3 rounded-[18px] bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">
          <p>배터리 절약 때문에 기록이 끊길 수 있어요.</p>
          <button
            type="button"
            onClick={onBattery}
            className="mt-2 rounded-full bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white"
          >
            끊기지 않게 설정
          </button>
        </div>
      )}
      <div className="mt-5">
        {!isCollecting ? (
          <button
            type="button"
            onClick={onStart}
            className="w-full rounded-full bg-blue-600 py-2.5 text-sm font-semibold text-white"
          >
            수집 시작
          </button>
        ) : confirmStop ? (
          <div>
            <p className="text-sm text-red-700 dark:text-red-300">
              중지하면 다시 켤 때까지 이동이 기록되지 않아요.
            </p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmStop(false)}
                className="flex-1 glass-button glass-press rounded-full py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                계속 수집
              </button>
              <button
                type="button"
                onClick={onStop}
                className="flex-1 rounded-full bg-red-600 py-2.5 text-sm font-semibold text-white"
              >
                정말 중지
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmStop(true)}
            className="w-full glass-button glass-press rounded-full py-2.5 text-sm font-semibold text-red-700 dark:text-red-300"
          >
            수집 중지
          </button>
        )}
      </div>
    </BottomSheet>
  );
}
