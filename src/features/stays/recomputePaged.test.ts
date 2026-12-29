import '../../db/testDb';
import { expect, it } from 'vitest';
import { recomputeStays } from './useDayTimeline';
import { insertPoint } from '../../db/points';
import { getAllStays } from '../../db/stays';

// 집 40분 → 회사 40분 → 집 40분, 1분 간격. 페이지(15)가 체류 하나보다 작아 넓혀 읽기도 거친다
it('나눠서 판정하고 동시에 불려도 체류가 빠지거나 겹치지 않는다', async () => {
  const start = Date.parse('2026-10-01T00:00:00Z');
  for (let i = 0; i < 120; i++) {
    const atWork = i >= 40 && i < 80;
    await insertPoint({
      ts: new Date(start + i * 60_000).toISOString(),
      lat: atWork ? 37.5 : 37.4,
      lng: 127,
      accuracy_m: 10,
      source: 'collector',
    });
  }

  const [a, b] = await Promise.all([recomputeStays(15), recomputeStays(15)]);

  const stays = await getAllStays();
  expect(stays.map((s) => Math.round(s.lat * 10) / 10)).toEqual([37.4, 37.5]);
  expect(a.ongoing?.lat).toBeCloseTo(37.4);
  expect(b.ongoing).toEqual(a.ongoing);
});
