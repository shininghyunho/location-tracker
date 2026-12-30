import { appLog } from './appLog';

// catch하지 않은 오류도 버그 신고에 첨부되도록 폰에 남긴다
export function logUncaughtErrors(): void {
  window.addEventListener('error', (e) => appLog('error', 'uncaught', e.message));
  window.addEventListener('unhandledrejection', (e) => appLog('error', 'uncaught', String(e.reason)));
}
