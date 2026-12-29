import { useState } from 'react';
import { BottomSheet } from '../../components/BottomSheet';
import type { LocationPermission } from './collectorPlugin';
import { t } from '../../i18n';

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
      return t.collector.always;
    case 'whenInUse':
      return t.collector.whenInUse;
    case 'denied':
      return t.collector.denied;
    default:
      return t.collector.unknown;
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
      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{t.collector.title}</h2>
      <dl className="mt-3 space-y-1.5 text-sm">
        <div className="flex justify-between">
          <dt className="text-slate-600 dark:text-slate-300">{t.collector.status}</dt>
          <dd
            className={
              isCollecting
                ? 'font-semibold text-emerald-700 dark:text-emerald-300'
                : 'font-semibold text-slate-600 dark:text-slate-300'
            }
          >
            {isCollecting ? t.collector.on : t.collector.off}
          </dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-slate-600 dark:text-slate-300">{t.collector.permission}</dt>
          <dd className="text-slate-700 dark:text-slate-300">{permLabel(permStatus)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-slate-600 dark:text-slate-300">{t.collector.total}</dt>
          <dd className="text-slate-700 dark:text-slate-300">
            {t.collector.points(totalPoints)}
          </dd>
        </div>
      </dl>
      {isCollecting && batteryExempt === false && (
        <div className="mt-3 rounded-[18px] bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">
          <p>{t.collector.batteryWarning}</p>
          <button
            type="button"
            onClick={onBattery}
            className="mt-2 rounded-full bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white"
          >
            {t.collector.batteryFix}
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
            {t.collector.start}
          </button>
        ) : confirmStop ? (
          <div>
            <p className="text-sm text-red-700 dark:text-red-300">
              {t.collector.stopWarning}
            </p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmStop(false)}
                className="flex-1 glass-button glass-press rounded-full py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                {t.collector.keep}
              </button>
              <button
                type="button"
                onClick={onStop}
                className="flex-1 rounded-full bg-red-600 py-2.5 text-sm font-semibold text-white"
              >
                {t.collector.confirmStop}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmStop(true)}
            className="w-full glass-button glass-press rounded-full py-2.5 text-sm font-semibold text-red-700 dark:text-red-300"
          >
            {t.collector.stop}
          </button>
        )}
      </div>
    </BottomSheet>
  );
}
