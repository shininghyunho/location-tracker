import { describe, expect, it } from 'vitest';
import { shouldPropose } from './proposal';

const newer = { current: '0.5.0-beta', latest: '0.6.0-beta' };
const today = '2026-12-27';

describe('shouldPropose', () => {
  it('새 버전이 있으면 제안하고, 최신이면 제안하지 않는다', () => {
    expect(shouldPropose(newer, null, today)).toBe(true);
    expect(shouldPropose({ ...newer, latest: '0.5.0-beta' }, null, today)).toBe(false);
  });

  it('오늘 미룬 버전은 제안하지 않고, 다음 날 다시 제안한다', () => {
    expect(shouldPropose(newer, '0.6.0-beta@2026-12-27', today)).toBe(false);
    expect(shouldPropose(newer, '0.6.0-beta@2026-12-26', today)).toBe(true);
  });

  it('미룬 것보다 새로운 버전이 나오면 같은 날에도 제안한다', () => {
    expect(shouldPropose({ ...newer, latest: '0.6.1-beta' }, '0.6.0-beta@2026-12-27', today)).toBe(true);
  });
});
