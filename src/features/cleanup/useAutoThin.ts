import { useEffect, useRef } from 'react';
import { App as CapApp } from '@capacitor/app';
import { appLog } from '../../lib/appLog';
import { todayStr } from '../../lib/date';
import { thinOldStays } from './thinOldStays';

const LAST_RUN_KEY = 'cleanup.lastRunDay';
let running = false;

// 하루 한 번만 정리한다. 실패하면 날짜를 남기지 않아 다음에 앱을 열 때 이어서 정리한다.
// 반환값은 지운 좌표 수(오늘 이미 했거나 실행 중이면 0)
export async function runDailyThin(): Promise<number> {
  const today = todayStr();
  if (running || localStorage.getItem(LAST_RUN_KEY) === today) return 0;
  running = true;
  try {
    const removed = await thinOldStays();
    localStorage.setItem(LAST_RUN_KEY, today);
    if (removed > 0) appLog('info', 'cleanup', `오래된 체류 좌표 ${removed}건 정리`);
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
export function useAutoThin(onThinned: () => void): void {
  const onThinnedRef = useRef(onThinned);
  onThinnedRef.current = onThinned;
  useEffect(() => {
    const run = () =>
      void runDailyThin().then((removed) => {
        if (removed > 0) onThinnedRef.current();
      });
    run();
    const sub = CapApp.addListener('resume', run);
    return () => {
      void sub.then((s) => s.remove());
    };
  }, []);
}
