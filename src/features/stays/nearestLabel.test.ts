import { testDb } from '../../db/testDb';
import { beforeEach, describe, expect, it } from 'vitest';
import { countNearbyUnlabeled, getNearbyLabels, nearestLabelIn, relabelNearbyUnlabeled } from './nearestLabel';
import { getDb } from '../../db/client';
import { countStaysByLabel } from '../../db/labels';
import { batchInsertStays, deleteStay, getAllStays, insertStay } from '../../db/stays';
import type { Stay } from '../../db/stays';

const BASE = { lat: 37.4048, lng: 126.6789 };
// 위도 1도 ≈ 111km → 0.0005도 ≈ 55m(반경 100m 안), 0.002도 ≈ 222m(밖)
const NEAR = { lat: BASE.lat + 0.0005, lng: BASE.lng };
const NEARER = { lat: BASE.lat + 0.0002, lng: BASE.lng };
const OUTSIDE = { lat: BASE.lat + 0.002, lng: BASE.lng };

let seq = 0;
function stay(place: { lat: number; lng: number }, label: string): Stay {
  return {
    id: ++seq,
    start_ts: '2026-07-25T09:00:00+09:00',
    end_ts: '2026-07-25T10:00:00+09:00',
    lat: place.lat,
    lng: place.lng,
    label,
    source: 'collector',
    deleted: 0,
  };
}

describe('nearestLabelIn — F5 라벨 자동 상속 매칭', () => {
  it('반경 안에 여러 라벨이 있으면 가장 가까운 라벨을 고른다', () => {
    const labeled = [stay(NEAR, '카페'), stay(NEARER, '집')];
    expect(nearestLabelIn(labeled, BASE.lat, BASE.lng)).toBe('집');
  });

  it('반경(100m) 밖의 라벨은 무시한다', () => {
    const labeled = [stay(OUTSIDE, '카페')];
    expect(nearestLabelIn(labeled, BASE.lat, BASE.lng)).toBeNull();
  });

  it('라벨된 체류가 없으면 null', () => {
    expect(nearestLabelIn([], BASE.lat, BASE.lng)).toBeNull();
  });

  it('거리가 같으면 먼저 온 체류의 라벨이 이긴다', () => {
    const labeled = [stay(NEAR, '먼저'), stay(NEAR, '나중')];
    expect(nearestLabelIn(labeled, BASE.lat, BASE.lng)).toBe('먼저');
  });
});

describe('저장된 체류에서 근처 찾기', () => {
  const saved = (hour: number, place: { lat: number; lng: number }, label: string | null) => {
    const start = Date.parse('2026-01-01T00:00:00Z') + hour * 3_600_000;
    return {
      start_ts: new Date(start).toISOString(),
      end_ts: new Date(start + 1_800_000).toISOString(),
      ...place,
      label,
      source: 'collector' as const,
    };
  };

  beforeEach(async () => {
    await getDb();
    testDb.raw.exec('DELETE FROM stays');
  });

  it('근처 이름은 반경 안에서 중복 없이 찾고 지운 체류는 뺀다', async () => {
    await insertStay(saved(0, BASE, '집'));
    await insertStay(saved(1, NEAR, '집'));
    await insertStay(saved(2, OUTSIDE, '회사'));
    await insertStay(saved(3, BASE, null));
    await deleteStay(await insertStay(saved(4, BASE, '지운 곳')));
    expect(await getNearbyLabels(BASE.lat, BASE.lng)).toEqual(['집']);
  });

  it('근처의 이름 없는 체류에만 이름을 붙인다 — 한 번에 바꾸는 500개를 넘어도 모두 바꾼다', async () => {
    await batchInsertStays(Array.from({ length: 501 }, (_, i) => saved(i, BASE, null)));
    await insertStay(saved(501, BASE, '이웃집'));
    await insertStay(saved(502, OUTSIDE, null));

    await relabelNearbyUnlabeled(BASE.lat, BASE.lng, '집');

    expect(await countStaysByLabel('집')).toBe(501);
    expect(await countStaysByLabel('이웃집')).toBe(1);
    expect((await getAllStays()).filter((s) => s.label === null)).toHaveLength(1);
  });

  it('이름을 붙일 때 함께 바뀌는 수는 반경 안의 이름 없고 지우지 않은 체류만 센다', async () => {
    await insertStay(saved(0, BASE, null));
    await insertStay(saved(1, NEAR, null));
    await insertStay(saved(2, NEAR, '카페'));
    await insertStay(saved(3, OUTSIDE, null));
    await deleteStay(await insertStay(saved(4, BASE, null)));
    expect(await countNearbyUnlabeled(BASE.lat, BASE.lng)).toBe(2);
  });
});
