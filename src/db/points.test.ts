import { testDb } from './testDb';
import { expect, it } from 'vitest';
import { compactDb, getUsedBytes } from './client';
import { batchInsertPoints, countPoints, deletePoints, getAllPoints, getPointsByDate, insertPoint } from './points';

const point = (ts: string) => ({ ts, lat: 37, lng: 127, accuracy_m: 10, source: 'collector' as const });

it('날짜별 좌표는 기록을 남긴 곳의 날짜로 찾고, 같은 시각의 좌표는 한 번만 저장한다', async () => {
  // UTC로는 모두 6월 30일이다
  await insertPoint(point('2026-07-01T08:00:00.000+09:00'));
  await insertPoint(point('2026-07-01T00:30:00.000+09:00'));
  await insertPoint(point('2026-06-30T23:59:00.000+09:00'));
  await insertPoint(point('2026-06-30T23:00:00.000Z')); // 첫 좌표와 같은 시각
  expect((await getPointsByDate('2026-07-01')).map((p) => p.ts)).toEqual([
    '2026-07-01T00:30:00.000+09:00',
    '2026-07-01T08:00:00.000+09:00',
  ]);
  expect(await countPoints()).toBe(3);
  expect(await deletePoints([])).toBe(0);
});

it('한 번에 지우는 500개를 넘어도 모두 지우고, 사용 용량이 줄며, 빈 공간을 없애도 남은 좌표는 그대로다', async () => {
  const start = Date.parse('2026-08-01T00:00:00Z');
  await batchInsertPoints(
    Array.from({ length: 2000 }, (_, i) => point(new Date(start + i * 60_000).toISOString())),
  );
  const all = await getAllPoints();
  const before = await getUsedBytes();

  expect(await deletePoints(all.slice(10).map((p) => p.id))).toBe(all.length - 10);
  expect(await getUsedBytes()).toBeLessThan(before);

  const freePages = () => testDb.raw.prepare('PRAGMA freelist_count').get()!.freelist_count;
  expect(freePages()).toBeGreaterThan(0);
  await compactDb();
  expect(freePages()).toBe(0);
  expect(await getAllPoints()).toEqual(all.slice(0, 10));
});

it('대량 저장은 1만 개씩 확정하고, 중간에 실패해도 다시 저장하면 빠진 좌표만 채워진다', async () => {
  testDb.raw.exec('DELETE FROM points');
  const start = Date.parse('2026-09-01T00:00:00Z');
  const points = Array.from({ length: 10_400 }, (_, i) => ({
    ...point(new Date(start + i * 1000).toISOString()),
    accuracy_m: null,
    lat: i === 10_300 ? 89 : 37,
  }));
  testDb.raw.exec(
    "CREATE TRIGGER fail_insert BEFORE INSERT ON points WHEN NEW.lat = 89 BEGIN SELECT RAISE(ABORT, 'disk'); END",
  );
  const progress: number[] = [];
  await expect(batchInsertPoints(points, (n) => progress.push(n))).rejects.toThrow('disk');
  expect(await countPoints()).toBe(10_000);
  expect(progress).toEqual([10_000]);

  testDb.raw.exec('DROP TRIGGER fail_insert');
  progress.length = 0;
  expect(await batchInsertPoints(points, (n) => progress.push(n))).toBe(400);
  expect(await countPoints()).toBe(10_400);
  expect(progress).toEqual([10_000, 400]);
});
