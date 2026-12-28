import { getUsedBytes } from '../../db/client';
import { deleteOldestPoints } from '../../db/points';
import { getLastCollectorStay } from '../../db/stays';
import { readText, removeStored, writeText } from '../../lib/storage';

const LIMIT_KEY = 'storage.limitBytes';
const MB = 1024 * 1024;
export const STORAGE_LIMITS = [500 * MB, 1024 * MB, 5 * 1024 * MB];

// null = 제한 없음(기본값). 모르는 값도 제한 없음으로 봐서 기록을 잘못 지우지 않는다
export function getStorageLimit(): number | null {
  const saved = Number(readText(LIMIT_KEY));
  return STORAGE_LIMITS.includes(saved) ? saved : null;
}

export function setStorageLimit(limit: number | null): void {
  if (limit === null) removeStored(LIMIT_KEY);
  else writeText(LIMIT_KEY, String(limit));
}

export function fmtBytes(bytes: number): string {
  const mb = bytes / MB;
  return mb >= 1024 ? `${Number((mb / 1024).toFixed(1))}GB` : `${Number(mb.toFixed(1))}MB`;
}

const BATCH = 5000;

// 한도를 넘으면 오래된 좌표부터 지운다. 용량의 대부분이 좌표라 체류 기록(장소 이름·통계)은 남긴다.
// 마지막 수집 체류부터는 지우지 않는다 — 체류 판정이 거기서 이어진다. 반환값은 지운 좌표 수
export async function enforceStorageLimit(batch = BATCH): Promise<number> {
  const limit = getStorageLimit();
  if (limit === null) return 0;
  const last = await getLastCollectorStay();
  if (!last) return 0;
  let removed = 0;
  while ((await getUsedBytes()) > limit) {
    const n = await deleteOldestPoints(last.start_ts, batch);
    if (n === 0) break;
    removed += n;
  }
  return removed;
}
