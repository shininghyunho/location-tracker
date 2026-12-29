import type { Point } from '../../db/points';
import type { Stay } from '../../db/stays';
import { haversineM } from '../../lib/geo';
import { DEFAULT_STAY_PARAMS } from '../stays/stayParams';

// 체류 중에도 이 간격마다 1개는 남긴다 — 그 시간에 수집이 살아 있었다는 증거
const KEEP_EVERY_MS = 3_600_000;

// 체류 하나의 구간에 든 점(시간순) 중 지워도 되는 점의 id.
// 체류 반경 안의 첫 점·끝 점·KEEP_EVERY_MS마다 1개, 그리고 반경 밖 점은 남긴다.
// 남은 점에 다시 돌려도 더 지우지 않는다(멱등)
export function pickRemovable(stay: Pick<Stay, 'lat' | 'lng'>, points: Point[]): number[] {
  const near = points.filter(
    (p) => haversineM(stay.lat, stay.lng, p.lat, p.lng) <= DEFAULT_STAY_PARAMS.radiusM,
  );
  const removable: number[] = [];
  let lastKeptMs = -Infinity;
  near.forEach((p, i) => {
    const t = Date.parse(p.ts);
    if (i === near.length - 1 || t - lastKeptMs >= KEEP_EVERY_MS) lastKeptMs = t;
    else removable.push(p.id);
  });
  return removable;
}
