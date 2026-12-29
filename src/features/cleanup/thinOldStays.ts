import { deletePoints, getCollectorPointsBetween } from '../../db/points';
import { getThinnableStays } from '../../db/stays';
import { toLocalIso } from '../../lib/localIso';
import { pickRemovable } from './pickRemovable';

const MIN_AGE_MS = 7 * 86_400_000; // 끝난 지 이보다 오래된 체류만 정리한다
const MIN_STAY_MS = 3_600_000; // 이보다 짧게 머문 체류는 건드리지 않는다

// 같은 장소에 오래 머문 구간의 오래된 수집 좌표를 솎아낸다. 이동 중이거나 짧게 머문 좌표는 그대로 둔다.
// 체류 단위로 지우므로 도중에 앱이 죽어도 다시 실행하면 이어서 정리된다. 반환값은 지운 좌표 수
export async function thinOldStays(now: number = Date.now()): Promise<number> {
  const stays = (await getThinnableStays(toLocalIso(now - MIN_AGE_MS))).filter(
    (s) => Date.parse(s.end_ts) - Date.parse(s.start_ts) >= MIN_STAY_MS,
  );
  let removed = 0;
  for (const s of stays) {
    const points = await getCollectorPointsBetween(s.start_ts, s.end_ts);
    removed += await deletePoints(pickRemovable(s, points));
  }
  return removed;
}
