import { describe, expect, it } from 'vitest';
import { pickRemovable } from './pickRemovable';
import type { Point } from '../../db/points';

const HOME = { lat: 37.4, lng: 127 };
const T0 = Date.parse('2026-10-01T00:00:00Z');

// id = 시작부터 지난 분
function pt(min: number, lat = HOME.lat): Point {
  return {
    id: min,
    ts: new Date(T0 + min * 60_000).toISOString(),
    lat,
    lng: HOME.lng,
    accuracy_m: 10,
    source: 'collector',
  };
}

function kept(points: Point[]): Point[] {
  const gone = new Set(pickRemovable(HOME, points));
  return points.filter((p) => !gone.has(p.id));
}

describe('pickRemovable', () => {
  const stay = Array.from({ length: 151 }, (_, i) => pt(i)); // 2시간 30분, 1분 간격

  it('시작·끝과 1시간마다 1개만 남긴다', () => {
    expect(kept(stay).map((p) => p.id)).toEqual([0, 60, 120, 150]);
  });

  it('남은 점에 다시 돌려도 더 지우지 않는다', () => {
    expect(pickRemovable(HOME, kept(stay))).toEqual([]);
  });

  it('체류 반경 밖의 점은 남긴다', () => {
    const points = stay.map((p) => (p.id === 30 ? pt(30, 37.41) : p)); // 약 1.1km
    expect(kept(points).map((p) => p.id)).toEqual([0, 30, 60, 120, 150]);
  });

  it('점이 없거나 하나뿐이면 지우지 않는다', () => {
    expect(pickRemovable(HOME, [])).toEqual([]);
    expect(pickRemovable(HOME, [pt(0)])).toEqual([]);
  });
});
