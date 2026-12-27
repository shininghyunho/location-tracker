import { useCallback, useEffect, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { appLog } from '../../lib/appLog';
import { fetchLatestRelease, isNewer } from './release';

const DISMISSED_KEY = 'update.dismissed';
// 정책(ADR-015): 업데이트를 미루면 앱을 5번 열 때마다 다시 제안한다
export const OPENS_PER_PROPOSAL = 5;
// 앱을 앞으로 가져올 때마다 확인하면 GitHub의 비로그인 호출 한도(IP당 시간당 60회)를 금방 쓴다
const CHECK_INTERVAL_MS = 60 * 60 * 1000;
let lastCheck: { at: number; latest: string } | null = null;

export interface Proposal {
  current: string;
  latest: string;
}

interface Dismissed {
  version: string;
  opens: number; // 미룬 뒤 앱을 연 횟수
}

function getDismissed(): Dismissed | null {
  try {
    return JSON.parse(localStorage.getItem(DISMISSED_KEY) ?? 'null') as Dismissed | null;
  } catch {
    return null; // v0.7.0-beta까지는 '버전@날짜' 문자열이었다
  }
}

function setDismissed(d: Dismissed) {
  localStorage.setItem(DISMISSED_KEY, JSON.stringify(d));
}

export function dismissVersion(version: string) {
  setDismissed({ version, opens: 0 });
}

export function countOpen() {
  const d = getDismissed();
  if (d) setDismissed({ ...d, opens: d.opens + 1 });
}

// 미룬 것보다 새로운 버전이 나오면 횟수를 채우지 않아도 바로 제안한다
export function shouldPropose(p: Proposal): boolean {
  if (!isNewer(p.latest, p.current)) return false;
  const d = getDismissed();
  return d?.version !== p.latest || d.opens >= OPENS_PER_PROPOSAL;
}

// 확인 간격 안에서는 앞서 받은 버전으로 판단한다 — 건너뛰면 5번째로 열어도 제안이 나오지 않는다
async function getLatestVersion(): Promise<string> {
  if (lastCheck && Date.now() - lastCheck.at < CHECK_INTERVAL_MS) return lastCheck.latest;
  const { version } = await fetchLatestRelease();
  lastCheck = { at: Date.now(), latest: version };
  return version;
}

async function checkProposal(): Promise<Proposal | null> {
  countOpen();
  try {
    const [latest, info] = await Promise.all([getLatestVersion(), CapApp.getInfo()]);
    const proposal = { current: info.version, latest };
    return shouldPropose(proposal) ? proposal : null;
  } catch (e) {
    // 사용자가 요청한 확인이 아니므로 화면에는 알리지 않고, 다음에 앱을 열 때 다시 확인한다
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
    if (proposal) dismissVersion(proposal.latest);
    setProposal(null);
  }, [proposal]);

  return { proposal, dismiss };
}
