import { expect, it } from 'vitest';
import { thinOldStays } from './thinOldStays';
import { getAllPoints, insertPoint } from '../../db/points';
import { deleteStay, getAllStays, insertStay } from '../../db/stays';
import { toLocalIso } from '../../lib/localIso';

const DAY = 86_400_000;
const NOW = Date.parse('2026-12-27T00:00:00Z');

// now 기준 daysAgo일 전에 시작한 30분 체류와 1분 간격 좌표 31개
async function addStay(daysAgo: number, source: 'collector' | 'import' = 'collector') {
  const start = NOW - daysAgo * DAY;
  for (let i = 0; i <= 30; i++) {
    await insertPoint({
      ts: toLocalIso(start + i * 60_000), lat: 37.4, lng: 127, accuracy_m: 10, source,
    });
  }
  return insertStay({
    start_ts: toLocalIso(start), end_ts: toLocalIso(start + 30 * 60_000),
    lat: 37.4, lng: 127, label: null, source,
  });
}

async function countOn(daysAgo: number): Promise<number> {
  const from = toLocalIso(NOW - daysAgo * DAY);
  const to = toLocalIso(NOW - daysAgo * DAY + 30 * 60_000);
  return (await getAllPoints()).filter((p) => p.ts >= from && p.ts <= to).length;
}

it('백업된 오래된 수집 체류만 정리한다', async () => {
  await addStay(40, 'import');
  await deleteStay(await addStay(30)); // 사용자가 지운 체류
  await addStay(20);
  // 체류로 판정되지 않은 이동 중 좌표
  await insertPoint({ ts: toLocalIso(NOW - 15 * DAY), lat: 37.45, lng: 127, accuracy_m: 10, source: 'collector' });
  await addStay(3); // 7일이 안 지남
  const backedUpId = Math.max(...(await getAllPoints()).map((p) => p.id));
  await addStay(10); // 오래됐지만 백업 뒤에 저장됨
  const staysBefore = await getAllStays();

  expect(await thinOldStays(backedUpId, NOW)).toBe(29);

  expect(await countOn(20)).toBe(2);
  for (const untouched of [40, 30, 10, 3]) expect(await countOn(untouched)).toBe(31);
  expect(await countOn(15)).toBe(1);
  expect(await getAllStays()).toEqual(staysBefore);
  expect(await thinOldStays(backedUpId, NOW)).toBe(0);

  // 시간이 지나 모두 7일을 넘겨도 마지막 수집 체류(3일 전)는 남긴다
  const allIds = Math.max(...(await getAllPoints()).map((p) => p.id));
  expect(await thinOldStays(allIds, NOW + 30 * DAY)).toBe(29);
  expect(await countOn(10)).toBe(2);
  expect(await countOn(3)).toBe(31);
});
