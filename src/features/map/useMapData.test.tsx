// @vitest-environment jsdom
import type { ReactNode } from 'react';
import { cleanup, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, expect, it, vi } from 'vitest';
import type { Stay } from '../../db/stays';
import type { Selection } from '../stays/selection';
import { useMapData } from './useMapData';

// 대표 좌표를 아직 읽는 중인 상태로 고정한다
vi.mock('../../db/labels', () => ({ getLabelCoords: () => new Promise(() => {}) }));
afterEach(cleanup);

const stay: Stay = {
  id: 1,
  start_ts: '2026-06-10T09:00:00.000+09:00',
  end_ts: '2026-06-10T10:00:00.000+09:00',
  lat: 37.5,
  lng: 127,
  label: '카페',
  source: 'import',
  deleted: 0,
};
const stays = [stay];

it('대표 좌표를 읽는 중에 카드를 골라도 궤적과 마커 배열은 새로 만들어지지 않는다', () => {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result, rerender } = renderHook(
    ({ selected }: { selected: Selection }) =>
      useMapData({ points: undefined, stays, ongoing: null, selected }),
    { wrapper, initialProps: { selected: null as Selection } },
  );
  const { trackPoints, stayMarkers } = result.current;
  rerender({ selected: stay });
  expect(result.current.focus).toEqual({ lat: 37.5, lng: 127 });
  expect(result.current.trackPoints).toBe(trackPoints);
  expect(result.current.stayMarkers).toBe(stayMarkers);
});
