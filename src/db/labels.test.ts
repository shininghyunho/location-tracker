import { testDb } from './testDb';
import { beforeEach, expect, it } from 'vitest';
import { getDb } from './client';
import {
  getAllLabels, getLabelCoords, getLabelVisitCounts, getStaysByLabel, updateStayLabel,
} from './labels';
import { countStays, deleteStay, getAllStays, insertStay } from './stays';

const HOME = { lat: 37.4, lng: 127 };
const FAR = { lat: 37.5, lng: 127 };
const stay = (day: number, label: string | null, place = HOME) => ({
  start_ts: `2026-07-${String(day).padStart(2, '0')}T09:00:00.000+09:00`,
  end_ts: `2026-07-${String(day).padStart(2, '0')}T10:00:00.000+09:00`,
  ...place, label, source: 'collector' as const,
});

beforeEach(async () => {
  await getDb();
  testDb.raw.exec('DELETE FROM stays');
});

it('이름별 조회는 지운 체류와 이름 없는 체류를 뺀다', async () => {
  await insertStay(stay(1, '집'));
  await insertStay(stay(2, '집', { lat: 37.4002, lng: 127.0002 }));
  await insertStay(stay(3, '회사', FAR));
  await insertStay(stay(4, null));
  await deleteStay(await insertStay(stay(5, '집', FAR)));
  await deleteStay(await insertStay(stay(6, '지운 곳')));

  expect(await countStays()).toBe(4);
  expect((await getStaysByLabel('집')).map((s) => s.start_ts.slice(8, 10))).toEqual(['02', '01']);
  expect((await getAllLabels()).sort()).toEqual(['집', '회사']);
  expect(await getLabelVisitCounts()).toEqual([
    { label: '집', visits: 2 },
    { label: '회사', visits: 1 },
  ]);
  const coords = await getLabelCoords();
  expect(Object.keys(coords).sort()).toEqual(['집', '회사']);
  expect(coords['집'].lat).toBeCloseTo(37.4001, 6);
  expect(coords['집'].lng).toBeCloseTo(127.0001, 6);
});

it('체류 하나의 이름만 바꾸고 지울 수 있다', async () => {
  const id = await insertStay(stay(1, '집'));
  await insertStay(stay(2, '집'));
  await updateStayLabel(id, '본가');
  expect((await getAllStays()).map((s) => s.label)).toEqual(['본가', '집']);
  await updateStayLabel(id, null);
  expect((await getAllStays()).map((s) => s.label)).toEqual([null, '집']);
});
