import { recordError } from './errorLog';

export type AppLogLevel = 'info' | 'warn' | 'error';

// 내부 오류 진단용 로거 — 오류 처리 경로에서 호출되므로 절대 throw하지 않는다
export function appLog(level: AppLogLevel, tag: string, message: string): void {
  console[level](`[${tag}] ${message}`);
  // 버그 신고에 첨부할 수 있게 경고와 오류만 폰에 남긴다
  if (level !== 'info') recordError(level, tag, message);
}
