import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BottomSheet } from '../../components/BottomSheet';
import { countPoints } from '../../db/points';
import { countStays } from '../../db/stays';
import { appLog } from '../../lib/appLog';
import { toDateStr, todayStr } from '../../lib/date';
import { exportBackup, getLastExportAt } from './exportBackup';
import { t } from '../../i18n';

interface BackupSheetProps {
  onClose: () => void;
}

// '2026-07-10 (15일 전)' — 백업이 오래됐는지 한눈에 보이게 경과일을 붙인다
function fmtLastExport(iso: string): string {
  const day = toDateStr(new Date(iso)); // 저장된 값은 UTC라 폰의 날짜로 바꾼다
  const diff = Math.floor((Date.parse(todayStr()) - Date.parse(day)) / 86_400_000);
  return `${day} (${diff === 0 ? t.common.today : t.date.daysAgo(diff)})`;
}

export function BackupSheet({ onClose }: BackupSheetProps) {
  const [exporting, setExporting] = useState(false);
  const [lastExportAt, setLastExportAt] = useState(getLastExportAt);
  const { data: pointCount = 0 } = useQuery({ queryKey: ['backup', 'points'], queryFn: countPoints });
  const { data: stayCount = 0 } = useQuery({ queryKey: ['backup', 'stays'], queryFn: countStays });

  const onExport = async () => {
    setExporting(true);
    try {
      if (await exportBackup()) setLastExportAt(getLastExportAt());
    } catch (err) {
      appLog('error', 'backup', String(err));
      window.alert(t.backup.failed);
    } finally {
      setExporting(false);
    }
  };

  return (
    <BottomSheet onClose={onClose}>
      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{t.backup.title}</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        {t.backup.intro}
      </p>
      <dl className="mt-3 space-y-1.5 text-sm">
        <div className="flex justify-between">
          <dt className="text-slate-600 dark:text-slate-300">{t.backup.kept}</dt>
          <dd className="text-slate-700 dark:text-slate-300">
            {t.backup.counts(pointCount, stayCount)}
          </dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-slate-600 dark:text-slate-300">{t.backup.last}</dt>
          <dd className="text-slate-700 dark:text-slate-300">
            {lastExportAt ? fmtLastExport(lastExportAt) : t.backup.never}
          </dd>
        </div>
      </dl>
      <button
        type="button"
        onClick={() => void onExport()}
        disabled={exporting}
        className="mt-5 w-full rounded-full bg-blue-600 py-2.5 text-sm font-semibold text-white disabled:bg-slate-300 dark:disabled:bg-slate-700"
      >
        {exporting ? t.backup.exporting : t.backup.export}
      </button>
      <p className="mt-2.5 text-center text-xs text-slate-600 dark:text-slate-400">
        {t.backup.note}
      </p>
      <button
        type="button"
        onClick={onClose}
        className="mt-5 w-full glass-button glass-press rounded-full py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
      >
        {t.common.close}
      </button>
    </BottomSheet>
  );
}
