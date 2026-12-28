import { useState } from 'react';
import type { ChangeEvent } from 'react';
import { appLog } from '../../lib/appLog';
import { importTimeline } from './importTimeline';
import type { ImportProgress } from './importTimeline';
import { EmptyTimelineError } from './parseTimeline';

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
      window.alert(
        `가져오기 완료: 위치 ${r.pointCount.toLocaleString()}건 · 체류 ${r.stayCount.toLocaleString()}건 추가`,
      );
    } catch (err) {
      appLog('error', 'import', String(err));
      window.alert(
        err instanceof EmptyTimelineError
          ? '이 파일에는 위치 기록이 없어요. 구글 지도의 내 타임라인에 기록이 있는지 확인한 뒤 다시 내보내 주세요.'
          : '가져오기 실패 — 파일 형식을 확인해주세요',
      );
    } finally {
      setImporting(null);
    }
  };

  return { importing, onImportFile };
}
