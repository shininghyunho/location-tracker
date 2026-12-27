import type { Point } from '../../db/points';
import type { Stay } from '../../db/stays';
import { haversineM } from '../../lib/geo';
import { DEFAULT_STAY_PARAMS } from '../stays/stayParams';

export interface ThinParams {
  minAgeMs: number; // 끝난 지 이보다 오래된 체류만 정리한다
  minStayMs: number; // 이보다 짧게 머문 체류는 건드리지 않는다
  keepEveryMs: number; // 체류 중에도 이 간격마다 1개는 남긴다 — 그 시간에 수집이 살아 있었다는 증거
  radiusM: number; // 체류 좌표에서 이보다 먼 점은 남긴다
}

export const DEFAULT_THIN_PARAMS: ThinParams = {
  minAgeMs: 7 * 86_400_000,
  minStayMs: 3_600_000,
  keepEveryMs: 3_600_000,
  radiusM: DEFAULT_STAY_PARAMS.radiusM,
};

// 체류 하나의 구간에 든 점(시간순) 중 지워도 되는 점의 id.
// 반경 안의 첫 점·끝 점·keepEveryMs마다 1개, 그리고 반경 밖 점은 남긴다.
// 남은 점에 다시 돌려도 더 지우지 않는다(멱등)
export function pickRemovable(
  stay: Pick<Stay, 'lat' | 'lng'>,
  points: Point[],
  params: ThinParams = DEFAULT_THIN_PARAMS,
): number[] {
  const near = points.filter(
    (p) => haversineM(stay.lat, stay.lng, p.lat, p.lng) <= params.radiusM,
  );
  const removable: number[] = [];
  let lastKeptMs = -Infinity;
  near.forEach((p, i) => {
    const t = Date.parse(p.ts);
    if (i === near.length - 1 || t - lastKeptMs >= params.keepEveryMs) lastKeptMs = t;
    else removable.push(p.id);
  });
  return removable;
}
