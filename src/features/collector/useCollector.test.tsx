// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CollectorStatus } from './collectorPlugin';

const h = vi.hoisted(() => ({
  listeners: {} as Record<string, (arg?: unknown) => void>,
  drained: [] as string[],
  legacyFails: false,
  status: { enabled: false, permission: 'notDetermined', batteryExempt: true } as CollectorStatus,
  granted: 'always' as CollectorStatus['permission'],
  exempt: true,
  start: vi.fn(),
}));

vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true } }));
vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }) },
}));
vi.mock('./collectorPlugin', () => ({
  Collector: {
    addListener: async (name: string, fn: () => void) => {
      h.listeners[name] = fn;
      return { remove: async () => {} };
    },
    getStatus: async () => h.status,
    requestPermission: async () => ({ ...h.status, permission: h.granted }),
    start: async () => {
      h.start();
      return { enabled: true, permission: h.granted, batteryExempt: h.exempt };
    },
    stop: async () => ({ ...h.status, enabled: false }),
  },
}));
vi.mock('./drainBacklog', () => ({
  drainBacklog: async (source: string) => {
    h.drained.push(source);
    if (source === 'legacy' && h.legacyFails) throw new Error('손상된 파일');
    return 0;
  },
}));

import { useCollector } from './useCollector';

beforeEach(() => {
  Object.assign(h, {
    drained: [],
    legacyFails: false,
    status: { enabled: false, permission: 'notDetermined', batteryExempt: true },
    granted: 'always',
    exempt: true,
  });
  h.start.mockClear();
});
afterEach(cleanup);

const render = () => renderHook(() => useCollector(() => {})).result;

describe('useCollector', () => {
  it('켜 둔 상태로 앱을 열면 켜짐으로 보이고, 이전 SDK 기록을 한 번만 먼저 옮긴다', async () => {
    h.status = { enabled: true, permission: 'always', batteryExempt: true };
    const result = render();
    await waitFor(() => expect(result.current.isCollecting).toBe(true));
    await waitFor(() => expect(h.drained).toEqual(['legacy', 'collector']));
    await act(async () => h.listeners.saved());
    expect(h.drained).toEqual(['legacy', 'collector', 'collector']);
  });

  it('이전 SDK 기록을 못 읽어도 새 기록은 옮긴다', async () => {
    h.legacyFails = true;
    render();
    await waitFor(() => expect(h.drained).toEqual(['legacy', 'collector']));
  });

  it('권한을 거부하면 수집을 켜지 않는다', async () => {
    h.granted = 'denied';
    const result = render();
    await act(() => result.current.start());
    expect(h.start).not.toHaveBeenCalled();
    expect(result.current).toMatchObject({ isCollecting: false, permStatus: 'denied' });
  });

  it('‘앱 사용 중에만 허용’이어도 켜고, 설정에서 바꾸고 돌아오면 권한이 갱신된다', async () => {
    h.granted = 'whenInUse';
    const result = render();
    await act(() => result.current.start());
    expect(result.current).toMatchObject({ isCollecting: true, permStatus: 'whenInUse' });
    act(() => h.listeners.statusChange({ enabled: true, permission: 'always', batteryExempt: true }));
    expect(result.current.permStatus).toBe('always');
  });

  it.each([
    ['최적화 대상이면 요청이 필요하다고 알리고', false],
    ['이미 제외됐으면 알리지 않고', true],
  ])('배터리: %s, 어느 쪽이든 수집은 켠다', async (_, exempt) => {
    h.exempt = exempt;
    const result = render();
    let needsBattery: boolean | undefined;
    await act(async () => {
      needsBattery = await result.current.start();
    });
    expect(needsBattery).toBe(!exempt);
    expect(result.current).toMatchObject({ isCollecting: true, batteryExempt: exempt });
  });
});
