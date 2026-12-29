import { afterEach, describe, expect, it, vi } from 'vitest';
import { daysBetween } from './date';

afterEach(() => vi.unstubAllEnvs());

describe('daysBetween', () => {
  it.each([
    ['2026-07-05', '2026-07-05', 0],
    ['2026-02-28', '2026-03-01', 1],
    ['2026-01-01', '2025-12-31', -1],
  ])('%s → %s = %i', (from, to, days) => {
    expect(daysBetween(from, to)).toBe(days);
  });

  it('서머타임이 바뀌는 날도 하루로 센다', () => {
    vi.stubEnv('TZ', 'America/New_York');
    expect(new Date('2026-07-05T12:00:00').getTimezoneOffset()).toBe(240);
    expect(daysBetween('2026-03-07', '2026-03-08')).toBe(1); // 23시간
    expect(daysBetween('2026-10-31', '2026-11-01')).toBe(1); // 25시간
  });
});
