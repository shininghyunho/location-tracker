import { compactDb } from '../../db/client';
import { deletePoints, getCollectorPointsBetween } from '../../db/points';
import { getThinnableStays } from '../../db/stays';
import { appLog } from '../../lib/appLog';
import { toLocalIso } from '../../lib/localIso';
import { DEFAULT_THIN_PARAMS, pickRemovable } from './pickRemovable';

// 오래된 체류 구간의 촘촘한 수집 좌표를 솎아낸다. 반환값은 지운 좌표 수.
// backedUpPointId: 마지막 백업에 담긴 가장 큰 좌표 id. 이보다 뒤에 저장된 좌표는 백업에 없으므로 지우지 않는다.
// 체류 단위로 지우므로 도중에 앱이 죽어도 다시 실행하면 이어서 정리된다.
export async function thinOldStays(
  backedUpPointId: number,
  now: number = Date.now(),
): Promise<number> {
  const stays = await getThinnableStays(toLocalIso(now - DEFAULT_THIN_PARAMS.minAgeMs));
  let removed = 0;
  for (const s of stays) {
    const points = await getCollectorPointsBetween(s.start_ts, s.end_ts);
    const ids = pickRemovable(s, points).filter((id) => id <= backedUpPointId);
    removed += await deletePoints(ids);
  }
  // 파일 줄이기는 실패해도(저장 공간 부족 등) 정리 결과는 유효하다 — 빈 공간은 새 좌표가 재사용한다
  if (removed > 0) {
    await compactDb().catch((e) => void appLog('warn', 'cleanup', `VACUUM 실패: ${String(e)}`));
  }
  return removed;
}
