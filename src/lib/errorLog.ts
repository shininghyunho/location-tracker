export interface ErrorEntry {
  level: 'warn' | 'error';
  tag: string;
  message: string;
  count: number;
}

const KEY = 'errorLog';
const MAX_ENTRIES = 20;
const MAX_LENGTH = 200;

// 오류 문구에 섞인 좌표·장소 이름·시각을 지운다. JSON 해석 오류처럼 원본 일부를 담은 문구는
// 따옴표 짝이 맞지 않을 수 있어, 첫 따옴표나 괄호부터 끝까지 지운다(can't의 '는 제외)
export function redact(message: string): string {
  return message
    .replace(/(?:["`{[]|(?<!\w)').*$/s, '…')
    .replace(/\d+(?:[.:\-T]\d+)+/g, '#')
    .replace(/\d{4,}/g, '#')
    .slice(0, MAX_LENGTH);
}

// 최근 것이 앞에 온다
export function getErrorLog(): ErrorEntry[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// 1분마다 반복되는 오류가 다른 기록을 밀어내지 않게, 같은 오류는 한 건으로 합쳐 횟수만 센다
export function recordError(level: ErrorEntry['level'], tag: string, message: string): void {
  try {
    const safe = redact(message);
    const log = getErrorLog();
    const same = log.find((e) => e.tag === tag && e.message === safe);
    const entry = { level, tag, message: safe, count: (same?.count ?? 0) + 1 };
    const next = [entry, ...log.filter((e) => e !== same)].slice(0, MAX_ENTRIES);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // 저장 공간이 없어도 원래 오류 처리는 계속되어야 한다
  }
}
