import { redact } from '../../lib/errorLog';
import { readJson, writeJson } from '../../lib/storage';

const KEY = 'report.sentErrors';
const MAX_ENTRIES = 20;

// 업데이트한 뒤에도 같은 오류가 나면 다시 보낼 수 있게 앱 버전까지 비교한다
const idOf = (appVersion: string, message: string) => `${appVersion} ${redact(message)}`;

function readSent(): unknown[] {
  const parsed = readJson(KEY);
  return Array.isArray(parsed) ? parsed : [];
}

export function wasSent(appVersion: string, message: string): boolean {
  return readSent().includes(idOf(appVersion, message));
}

export function markSent(appVersion: string, message: string): void {
  try {
    writeJson(KEY, [idOf(appVersion, message), ...readSent()].slice(0, MAX_ENTRIES));
  } catch {
    // 저장 공간이 없어 적지 못해도 오류는 이미 보냈다. 다음에 보내기 버튼이 다시 보일 뿐이다
  }
}
