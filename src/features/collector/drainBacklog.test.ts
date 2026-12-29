import '../../db/testDb';
import { describe, expect, it } from 'vitest';
import { drainBacklog } from './drainBacklog';
import type { LocationBacklogPlugin } from './drainBacklog';
import { countPoints } from '../../db/points';

const T0 = Date.parse('2026-09-28T00:00:00Z');

function fakeBacklog(count: number) {
  let rows = Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    timestamp: new Date(T0 + i * 60_000).toISOString(),
    lat: 37.4,
    lng: 126.6,
  }));
  const reads: number[] = [];
  const plugin: LocationBacklogPlugin = {
    read: async ({ afterId, limit }) => {
      const page = rows.filter((r) => r.id > afterId).slice(0, limit);
      reads.push(page.length);
      // id 2는 네이티브가 해석하지 못한 레코드 — records에서 빠지고 lastId만 전진한다
      return { records: page.filter((r) => r.id !== 2), lastId: page.at(-1)?.id ?? afterId };
    },
    remove: async ({ ids }) => {
      const gone = new Set(ids);
      rows = rows.filter((r) => !gone.has(r.id));
    },
  };
  return { plugin, reads, remaining: () => rows.map((r) => r.id) };
}

describe('drainBacklog', () => {
  it('큰 백로그를 묶음으로 나눠 전부 옮기고, 옮긴 레코드만 지운다', async () => {
    const { plugin, reads, remaining } = fakeBacklog(2000);
    let notified = 0;

    const moved = await drainBacklog('collector', () => notified++, plugin);

    expect(moved).toBe(1999);
    expect(Math.max(...reads)).toBeLessThanOrEqual(900);
    expect(await countPoints()).toBe(1999);
    expect(remaining()).toEqual([2]);
    expect(notified).toBeGreaterThan(0);
  });

  it('저장이 끝나기 전에는 지우지 않는다 — 삭제가 실패해도 다시 돌리면 중복 없이 끝난다', async () => {
    const { plugin, remaining } = fakeBacklog(10);
    const before = await countPoints();
    const broken = { ...plugin, remove: () => Promise.reject(new Error('locked')) };

    await expect(drainBacklog('collector', () => {}, broken)).rejects.toThrow('locked');
    expect(remaining()).toHaveLength(10);

    await drainBacklog('collector', () => {}, plugin);
    expect(remaining()).toEqual([2]);
    expect(await countPoints()).toBe(before);
  });
});
