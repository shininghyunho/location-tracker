import '../../db/testDb';
import { expect, it } from 'vitest';
import { thinOldStays } from './thinOldStays';
import { getAllPoints, insertPoint } from '../../db/points';
import { deleteStay, getAllStays, insertStay } from '../../db/stays';
import { toLocalIso } from '../../lib/localIso';

const DAY = 86_400_000;
const NOW = Date.parse('2026-12-27T00:00:00Z');

// now 기준 daysAgo일 전에 시작한 체류와 1분 간격 좌표(양 끝 포함이라 minutes + 1개)
async function addStay(daysAgo: number, minutes: number, source: 'collector' | 'import' = 'collector') {
  const start = NOW - daysAgo * DAY;
  for (let i = 0; i <= minutes; i++) {
    await insertPoint({
      ts: toLocalIso(start + i * 60_000), lat: 37.4, lng: 127, accuracy_m: 10, source,
    });
  }
  return insertStay({
    start_ts: toLocalIso(start), end_ts: toLocalIso(start + minutes * 60_000),
    lat: 37.4, lng: 127, label: null, source,
  });
}

async function countOn(daysAgo: number): Promise<number> {
  const from = toLocalIso(NOW - daysAgo * DAY);
  const to = toLocalIso(NOW - daysAgo * DAY + DAY / 2);
  return (await getAllPoints()).filter((p) => p.ts >= from && p.ts <= to).length;
}

it('7일이 지난, 1시간 이상 머문 수집 체류만 정리한다', async () => {
  await addStay(40, 90, 'import');
  await deleteStay(await addStay(30, 90)); // 사용자가 지운 체류
  await addStay(20, 90);
  await addStay(18, 59); // 짧게 머문 곳
  // 이동 중 좌표 — 체류가 없다
  for (let i = 0; i < 90; i++) {
    await insertPoint({
      ts: toLocalIso(NOW - 15 * DAY + i * 60_000), lat: 37.4 + i * 0.005, lng: 127, accuracy_m: 10, source: 'collector',
    });
  }
  await addStay(3, 90); // 7일이 안 지남
  const staysBefore = await getAllStays();

  expect(await thinOldStays(NOW)).toBe(88);

  expect(await countOn(20)).toBe(3); // 시작, 1시간 뒤, 끝
  expect(await countOn(18)).toBe(60);
  expect(await countOn(15)).toBe(90);
  for (const untouched of [40, 30, 3]) expect(await countOn(untouched)).toBe(91);
  expect(await getAllStays()).toEqual(staysBefore);
  expect(await thinOldStays(NOW)).toBe(0);

  // 7일을 넘겨도 마지막 수집 체류(3일 전)는 남긴다
  expect(await thinOldStays(NOW + 30 * DAY)).toBe(0);
});
