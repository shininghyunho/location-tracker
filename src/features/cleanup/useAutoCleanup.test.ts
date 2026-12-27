import { beforeEach, expect, it, vi } from 'vitest';
import { runDailyCleanup } from './useAutoCleanup';
import { thinOldStays } from './thinOldStays';

vi.mock('./thinOldStays', () => ({ thinOldStays: vi.fn() }));
const thin = vi.mocked(thinOldStays);

beforeEach(() => {
  thin.mockReset();
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  });
});

it('하루 한 번만 정리하고, 동시에 불려도 겹쳐 돌지 않는다', async () => {
  thin.mockResolvedValue(5);
  expect(await Promise.all([runDailyCleanup(), runDailyCleanup()])).toEqual([5, 0]);
  expect(await runDailyCleanup()).toBe(0);
  expect(thin).toHaveBeenCalledTimes(1);
});

it('실패하면 다음 호출에서 다시 시도한다', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  thin.mockRejectedValueOnce(new Error('locked')).mockResolvedValueOnce(3);
  expect(await runDailyCleanup()).toBe(0);
  expect(await runDailyCleanup()).toBe(3);
});
