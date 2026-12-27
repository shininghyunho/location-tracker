import { useCallback, useEffect, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { appLog } from '../../lib/appLog';
import { todayStr } from '../../lib/date';
import { fetchLatestRelease, isNewer } from './release';

const DISMISSED_KEY = 'update.dismissed';
// 앱을 앞으로 가져올 때마다 확인하면 GitHub의 비로그인 호출 한도(IP당 시간당 60회)를 금방 쓴다
const CHECK_INTERVAL_MS = 60 * 60 * 1000;
let lastCheckedAt: number | null = null;

export interface Proposal {
  current: string;
  latest: string;
}

const dismissedMark = (version: string, today: string) => `${version}@${today}`;

// [나중에]를 누른 버전은 그날만 다시 제안하지 않는다. 더 새로운 버전이 나오면 같은 날이라도 제안한다
export function shouldPropose(p: Proposal, dismissed: string | null, today: string): boolean {
  return isNewer(p.latest, p.current) && dismissed !== dismissedMark(p.latest, today);
}

async function checkProposal(): Promise<Proposal | null> {
  const now = Date.now();
  if (lastCheckedAt !== null && now - lastCheckedAt < CHECK_INTERVAL_MS) return null;
  lastCheckedAt = now;
  try {
    const [release, info] = await Promise.all([fetchLatestRelease(), CapApp.getInfo()]);
    const proposal = { current: info.version, latest: release.version };
    return shouldPropose(proposal, localStorage.getItem(DISMISSED_KEY), todayStr()) ? proposal : null;
  } catch (e) {
    // 사용자가 요청한 확인이 아니므로 화면에는 알리지 않고, 다음에 앱을 열 때 다시 확인한다
    lastCheckedAt = null;
    appLog('warn', 'update', `새 버전 확인 실패: ${String(e)}`);
    return null;
  }
}

// 상시 수집 때문에 앱이 며칠씩 살아 있어, 새로 열 때뿐 아니라 다시 앞으로 가져올 때도 확인한다
export function useUpdateProposal(): { proposal: Proposal | null; dismiss: () => void } {
  const [proposal, setProposal] = useState<Proposal | null>(null);
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const run = () =>
      void checkProposal().then((p) => {
        if (p) setProposal(p);
      });
    run();
    const sub = CapApp.addListener('resume', run);
    return () => {
      void sub.then((s) => s.remove());
    };
  }, []);

  const dismiss = useCallback(() => {
    if (proposal) localStorage.setItem(DISMISSED_KEY, dismissedMark(proposal.latest, todayStr()));
    setProposal(null);
  }, [proposal]);

  return { proposal, dismiss };
}
