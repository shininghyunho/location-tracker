import { useState } from 'react';
import type { ChangeEvent } from 'react';
import { appLog } from '../../lib/appLog';
import { importTimeline } from './importTimeline';
import type { ImportProgress } from './importTimeline';
import { EmptyTimelineError } from './parseTimeline';
import { t } from '../../i18n';

// 고른 파일을 가져오고 결과를 알린다. importing = 진행률(가져오는 중이 아니면 null)
export function useImportFile(onImported: () => void) {
  const [importing, setImporting] = useState<ImportProgress | null>(null);

  const onImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // 같은 파일을 다시 선택해도 change 이벤트가 뜨도록 초기화
    if (!file) return;
    setImporting({ done: 0, total: 0 });
    try {
      const r = await importTimeline(file, setImporting);
      onImported();
      window.alert(t.import.done(r.pointCount, r.stayCount));
    } catch (err) {
      appLog('error', 'import', String(err));
      window.alert(err instanceof EmptyTimelineError ? t.import.empty : t.import.failed);
    } finally {
      setImporting(null);
    }
  };

  return { importing, onImportFile };
}
