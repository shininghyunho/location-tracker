// localStorage에 직접 접근하는 유일한 파일. 새 키는 여기와 ADR-011의 키 목록에 함께 추가한다
export type StorageKey =
  | 'searchHistory'
  | 'kakaoSuggestQuota'
  | 'themeMode' // index.html 인라인 스크립트도 이 키를 읽는다
  | 'backup.lastExportAt'
  | 'cleanup.lastRunDay'
  | 'storage.limitBytes'
  | 'importHint'
  | 'featureHints'
  | 'update.dismissed'
  | 'placeTapHint'
  | 'errorLog'
  | 'report.sentErrors'
  | 'language';

export function readText(key: StorageKey): string | null {
  return localStorage.getItem(key);
}

// 저장 공간이 없으면 예외가 난다. 무시할지는 호출하는 쪽이 정한다
export function writeText(key: StorageKey, value: string): void {
  localStorage.setItem(key, value);
}

// 저장값이 없거나 JSON으로 해석할 수 없으면 null. 값의 모양은 호출하는 쪽이 확인한다
export function readJson(key: StorageKey): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

export function writeJson(key: StorageKey, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export function removeStored(key: StorageKey): void {
  localStorage.removeItem(key);
}
