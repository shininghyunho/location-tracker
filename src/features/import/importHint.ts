import { countPoints } from '../../db/points';
import { readText, writeText } from '../../lib/storage';

const KEY = 'importHint';

// 첫 설치인지는 첫 실행 때 한 번만 정해 저장한다 — 매번 기록 유무로 판단하면 수집을 시작하자마자 안내가 사라진다.
// 저장값이 없는데 기록이 있으면 이 기능이 생기기 전부터 쓰던 사용자라 안내하지 않는다
export async function resolveImportHint(): Promise<boolean> {
  const saved = readText(KEY);
  if (saved !== null) return saved === 'show';
  const show = (await countPoints()) === 0;
  // 기록을 세는 사이에 안내를 열어 'done'이 저장됐으면 덮어쓰지 않는다
  if (readText(KEY) !== null) return false;
  writeText(KEY, show ? 'show' : 'done');
  return show;
}

export const isImportHintSaved = () => readText(KEY) === 'show';

export function dismissImportHint() {
  writeText(KEY, 'done');
}
