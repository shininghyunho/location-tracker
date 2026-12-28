import { useEffect, useRef } from 'react';
import { App as CapApp } from '@capacitor/app';
import { compactDb } from '../../db/client';
import { appLog } from '../../lib/appLog';
import { todayStr } from '../../lib/date';
import { readText, writeText } from '../../lib/storage';
import { enforceStorageLimit } from './storageLimit';
import { thinOldStays } from './thinOldStays';

const LAST_RUN_KEY = 'cleanup.lastRunDay';
// 파일 전체를 새로 쓰는 VACUUM은 많이 지웠을 때만 한다 — 매일 지우는 양의 빈 공간은 새 좌표가 재사용한다
const COMPACT_MIN_REMOVED = 10_000;
let running = false;

// 하루 한 번만 정리한다. 실패하면 날짜를 남기지 않아 다음에 앱을 열 때 이어서 정리한다.
// 반환값은 지운 좌표 수(오늘 이미 했거나 실행 중이면 0)
export async function runDailyCleanup(): Promise<number> {
  const today = todayStr();
  if (running || readText(LAST_RUN_KEY) === today) return 0;
  running = true;
  try {
    // 솎아내기로 먼저 공간을 비워서, 용량 제한으로 지우는 양을 줄인다
    const thinned = await thinOldStays();
    const trimmed = await enforceStorageLimit();
    const removed = thinned + trimmed;
    // 파일 줄이기는 실패해도(저장 공간 부족 등) 정리 결과는 유효하다
    if (removed >= COMPACT_MIN_REMOVED) {
      await compactDb().catch((e) => appLog('warn', 'cleanup', `VACUUM 실패: ${String(e)}`));
    }
    writeText(LAST_RUN_KEY, today);
    if (removed > 0) appLog('info', 'cleanup', `오래된 체류 좌표 ${thinned}건, 용량 초과 좌표 ${trimmed}건 정리`);
    return removed;
  } catch (e) {
    appLog('error', 'cleanup', String(e));
    return 0;
  } finally {
    running = false;
  }
}

// 앱을 새로 열 때와 다시 앞으로 가져올 때 실행한다. 상시 수집 때문에 앱이 며칠씩 살아 있어
// 새로 열 때만 돌리면 오래 실행되지 않을 수 있다
export function useAutoCleanup(onCleaned: () => void): void {
  const onCleanedRef = useRef(onCleaned);
  onCleanedRef.current = onCleaned;
  useEffect(() => {
    const run = () =>
      void runDailyCleanup().then((removed) => {
        if (removed > 0) onCleanedRef.current();
      });
    run();
    const sub = CapApp.addListener('resume', run);
    return () => {
      void sub.then((s) => s.remove());
    };
  }, []);
}
