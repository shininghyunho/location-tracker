import { beforeEach, describe, expect, it, vi } from 'vitest';
import { countOpen, dismissVersion, shouldPropose } from './proposal';

const newer = { current: '0.5.0-beta', latest: '0.6.0-beta' };

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  });
});

// 앱을 n번 열면서 매번 제안이 나오는지 기록한다
const openTimes = (n: number) =>
  Array.from({ length: n }, () => {
    countOpen();
    return shouldPropose(newer);
  });

describe('shouldPropose', () => {
  it('새 버전이 있으면 제안하고, 최신이면 제안하지 않는다', () => {
    expect(shouldPropose(newer)).toBe(true);
    expect(shouldPropose({ ...newer, latest: '0.5.0-beta' })).toBe(false);
  });

  it('미루면 앱을 5번째로 열 때마다 다시 제안한다', () => {
    for (let round = 0; round < 2; round++) {
      dismissVersion(newer.latest);
      expect(shouldPropose(newer)).toBe(false);
      expect(openTimes(5)).toEqual([false, false, false, false, true]);
    }
  });

  it('5번째에 제안하지 못했으면 다음에 열 때 제안한다', () => {
    dismissVersion(newer.latest);
    expect(openTimes(6).slice(4)).toEqual([true, true]);
  });

  it('미룬 것보다 새로운 버전이 나오면 바로 제안한다', () => {
    dismissVersion(newer.latest);
    expect(shouldPropose({ ...newer, latest: '0.6.1-beta' })).toBe(true);
  });

  it('이전 버전이 저장한 값은 미룬 적 없는 것으로 본다', () => {
    store.set('update.dismissed', '0.6.0-beta@2026-12-27');
    countOpen();
    expect(shouldPropose(newer)).toBe(true);
  });
});
