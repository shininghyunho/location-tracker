import { useSyncExternalStore } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { appLog } from '../../lib/appLog';
import { fetchLatestRelease, isNewer } from './release';
import { t } from '../../i18n';

interface AppUpdatePlugin {
  download(options: { url: string; sha256: string }): Promise<void>;
  install(): Promise<void>;
  addListener(
    event: 'progress',
    listener: (e: { percent: number }) => void,
  ): Promise<PluginListenerHandle>;
}

const AppUpdate = registerPlugin<AppUpdatePlugin>('AppUpdate');

// 스토어용 앱과 웹에는 이 플러그인이 없다. 구글 플레이는 앱이 스스로 업데이트하는 것을 금지한다(ADR-022)
export const canSelfUpdate = () => Capacitor.isPluginAvailable('AppUpdate');

export type UpdateState =
  | { step: 'idle' | 'checking' | 'latest' }
  | { step: 'downloading'; version: string; percent: number }
  | { step: 'ready'; version: string }
  | { step: 'error'; message: string };

// 시트를 닫아도 다운로드는 계속되므로 상태를 컴포넌트 밖에 둔다
let state: UpdateState = { step: 'idle' };
const listeners = new Set<() => void>();

function setState(next: UpdateState) {
  state = next;
  listeners.forEach((l) => l());
}

export function useUpdateState(): UpdateState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

export async function runUpdate(): Promise<void> {
  if (state.step === 'checking' || state.step === 'downloading') return;
  setState({ step: 'checking' });
  let progress: PluginListenerHandle | undefined;
  let failMessage = t.update.checkFailed;
  try {
    const [release, info] = await Promise.all([fetchLatestRelease(), CapApp.getInfo()]);
    if (!isNewer(release.version, info.version)) {
      setState({ step: 'latest' });
      return;
    }
    const { version } = release;
    failMessage = t.update.downloadFailed;
    setState({ step: 'downloading', version, percent: 0 });
    progress = await AppUpdate.addListener('progress', ({ percent }) => {
      if (state.step === 'downloading') setState({ step: 'downloading', version, percent });
    });
    await AppUpdate.download({ url: release.url, sha256: release.sha256 });
    setState({ step: 'ready', version });
    failMessage = t.update.installFailed;
    await AppUpdate.install();
  } catch (e) {
    appLog('error', 'update', String(e));
    setState({ step: 'error', message: failMessage });
  } finally {
    void progress?.remove();
  }
}
