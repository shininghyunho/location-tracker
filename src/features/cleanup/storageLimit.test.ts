import '../../db/testDb';
import { beforeEach, expect, it, vi } from 'vitest';
import { enforceStorageLimit, fmtBytes, getStorageLimit, setStorageLimit, STORAGE_LIMITS } from './storageLimit';
import { countPoints, getAllPoints, insertPoint } from '../../db/points';
import { getAllStays, insertStay } from '../../db/stays';

const LIMIT = STORAGE_LIMITS[0];
// 좌표 10개가 정확히 한도인 DB를 흉내 낸다
vi.mock('../../db/client', async (original) => ({
  ...(await original<object>()),
  getUsedBytes: async () => ((await countPoints()) * LIMIT) / 10,
}));

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
});

const ts = (day: number) => `2026-07-${String(day).padStart(2, '0')}T09:00:00.000+09:00`;

it('저장된 값이 없거나 알 수 없는 값이면 제한 없음이다', () => {
  expect(getStorageLimit()).toBeNull();
  store.set('storage.limitBytes', '1');
  expect(getStorageLimit()).toBeNull();
  setStorageLimit(LIMIT);
  expect(getStorageLimit()).toBe(LIMIT);
  setStorageLimit(null);
  expect(getStorageLimit()).toBeNull();
});

it('용량을 읽기 쉬운 단위로 바꾼다', () => {
  expect(STORAGE_LIMITS.map(fmtBytes)).toEqual(['500MB', '1GB', '5GB']);
});

it('한도를 넘은 만큼만 오래된 좌표부터 지우고, 체류와 마지막 체류 이후 좌표는 남긴다', async () => {
  for (let d = 1; d <= 16; d++) {
    await insertPoint({ ts: ts(d), lat: 37, lng: 127, accuracy_m: 10, source: d <= 3 ? 'import' : 'collector' });
  }
  await insertStay({ start_ts: ts(4), end_ts: ts(5), lat: 37, lng: 127, label: '집', source: 'collector' });
  await insertStay({ start_ts: ts(14), end_ts: ts(15), lat: 37, lng: 127, label: null, source: 'collector' });

  expect(await enforceStorageLimit(2)).toBe(0); // 제한 없음

  setStorageLimit(LIMIT);
  expect(await enforceStorageLimit(2)).toBe(6);
  expect((await getAllPoints())[0].ts).toBe(ts(7));
  expect(await enforceStorageLimit(2)).toBe(0);
  expect(await getAllStays()).toHaveLength(2);

  // 마지막 체류 이후만으로 한도를 넘으면 그 앞까지만 지우고 멈춘다
  for (let d = 17; d <= 28; d++) {
    await insertPoint({ ts: ts(d), lat: 37, lng: 127, accuracy_m: 10, source: 'collector' });
  }
  expect(await enforceStorageLimit(5)).toBe(7);
  expect((await getAllPoints())[0].ts).toBe(ts(14));
});
