import { testDb } from '../../db/testDb';
import { beforeEach, expect, it } from 'vitest';
import { recomputeStays, saveOngoing } from './recomputeStays';
import { insertPoint } from '../../db/points';
import { getAllStays } from '../../db/stays';

const START = Date.parse('2026-10-01T00:00:00Z');

async function stayAt(lat: number, fromMin: number, toMin: number) {
  for (let i = fromMin; i < toMin; i++) {
    const ts = new Date(START + i * 60_000).toISOString();
    await insertPoint({ ts, lat, lng: 127, accuracy_m: 10, source: 'collector' });
  }
}

beforeEach(async () => {
  await getAllStays(); // 표를 먼저 만든다
  testDb.raw.exec('DELETE FROM stays; DELETE FROM points;');
  await stayAt(37.4, 0, 40);
});

it('수정을 연달아 눌러도 체류는 하나만 저장하고 같은 체류를 돌려준다', async () => {
  const { ongoing } = await recomputeStays();

  const [a, b] = await Promise.all([saveOngoing(ongoing!), saveOngoing(ongoing!)]);

  expect(b).toEqual(a);
  expect(await getAllStays()).toEqual([a]);
});

it('누르는 사이 재계산이 먼저 확정했으면 그 체류를 돌려준다', async () => {
  const { ongoing } = await recomputeStays();
  await stayAt(37.5, 40, 80); // 화면이 갱신되기 전에 장소를 떠났다

  const [, saved] = await Promise.all([recomputeStays(), saveOngoing(ongoing!)]);

  expect(await getAllStays()).toEqual([saved]);
});

it('저장한 뒤 재계산하면 새 체류를 만들지 않고 진행 중으로 이어진다', async () => {
  const { ongoing } = await recomputeStays();

  const [saved, next] = await Promise.all([saveOngoing(ongoing!), recomputeStays()]);

  expect(next).toEqual({ ongoing: null, liveStayId: saved.id });
  expect(await getAllStays()).toHaveLength(1);
});
