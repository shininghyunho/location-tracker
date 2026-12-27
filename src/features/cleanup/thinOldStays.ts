import { compactDb } from '../../db/client';
import { deletePoints, getCollectorPointsBetween } from '../../db/points';
import { getThinnableStays } from '../../db/stays';
import { appLog } from '../../lib/appLog';
import { toLocalIso } from '../../lib/localIso';
import { DEFAULT_THIN_PARAMS, pickRemovable } from './pickRemovable';

// 파일 전체를 새로 쓰는 VACUUM은 많이 지웠을 때만 한다 — 매일 지우는 양의 빈 공간은 새 좌표가 재사용한다
const COMPACT_MIN_REMOVED = 10_000;

// 같은 장소에 오래 머문 구간의 오래된 수집 좌표를 솎아낸다. 이동 중이거나 짧게 머문 좌표는 그대로 둔다.
// 체류 단위로 지우므로 도중에 앱이 죽어도 다시 실행하면 이어서 정리된다. 반환값은 지운 좌표 수
export async function thinOldStays(now: number = Date.now()): Promise<number> {
  const { minAgeMs, minStayMs } = DEFAULT_THIN_PARAMS;
  const stays = (await getThinnableStays(toLocalIso(now - minAgeMs))).filter(
    (s) => Date.parse(s.end_ts) - Date.parse(s.start_ts) >= minStayMs,
  );
  let removed = 0;
  for (const s of stays) {
    const points = await getCollectorPointsBetween(s.start_ts, s.end_ts);
    removed += await deletePoints(pickRemovable(s, points));
  }
  // 파일 줄이기는 실패해도(저장 공간 부족 등) 정리 결과는 유효하다
  if (removed >= COMPACT_MIN_REMOVED) {
    await compactDb().catch((e) => appLog('warn', 'cleanup', `VACUUM 실패: ${String(e)}`));
  }
  return removed;
}
