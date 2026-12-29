import type { Point } from '../../db/points';
import { haversineM } from '../../lib/geo';

// 이동 중 오래된 캐시 위치(stale 픽스)가 최신 픽스처럼 끼어들어 궤적이 역주행 지그재그를 그린다.
// stale 픽스 = 방금 지나온 위치의 메아리 — 그 정의로 거른다:
// 직전 유지점에서 JUMP_M 넘게 튀었는데, 그 위치가 MIN_AGE_MS~MAX_AGE_MS 전 지나온 유지점 반경 ECHO_M 안이면 제외.
// 체류(제자리)는 직전 점과 가까워 JUMP_M에 안 걸리고, 같은 길 재방문은 MAX_AGE_MS 밖이라 안전.
const ECHO_M = 50;
const JUMP_M = 50;
const MIN_AGE_MS = 90_000;
const MAX_AGE_MS = 10 * 60_000;

export function dropStaleEchoes(points: Point[]): Point[] {
  const kept: Point[] = [];
  for (const p of points) {
    const prev = kept.at(-1);
    if (prev && haversineM(prev.lat, prev.lng, p.lat, p.lng) > JUMP_M) {
      const t = Date.parse(p.ts);
      const isEcho = kept.some((k) => {
        const age = t - Date.parse(k.ts);
        return (
          age >= MIN_AGE_MS &&
          age <= MAX_AGE_MS &&
          haversineM(k.lat, k.lng, p.lat, p.lng) <= ECHO_M
        );
      });
      if (isEcho) continue;
    }
    kept.push(p);
  }
  return kept;
}
