// @vitest-environment jsdom
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getStaysByDate } from '../../db/stays';
import { addDaysStr, todayStr } from '../../lib/date';
import { TIMELINE } from '../../lib/queryKeys';
import { useDayTimeline } from './useDayTimeline';

vi.mock('../../db/stays', () => ({
  getLastCollectorStay: vi.fn(async () => null),
  getStaysByDate: vi.fn(async (date: string) => [{ id: Number(date.slice(8)) }]),
  insertStay: vi.fn(),
  updateStayEnd: vi.fn(),
}));
vi.mock('../../db/points', () => ({
  getCollectorPointsAfter: vi.fn(async () => []),
  getPointsByDate: vi.fn(async () => []),
}));
vi.mock('../../db/labels', () => ({ findNearestLabel: vi.fn(async () => null) }));

let client: QueryClient;
beforeEach(() => {
  client = new QueryClient();
  vi.mocked(getStaysByDate).mockClear();
});
afterEach(() => {
  cleanup();
  client.clear();
});

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);
const open = (date: string) =>
  renderHook(({ d }) => useDayTimeline(d), { wrapper, initialProps: { d: date } });
const readDates = () => vi.mocked(getStaysByDate).mock.calls.map(([d]) => d);

it('앞뒤 2일을 미리 읽어, 넘기자마자 그 날짜의 기록을 돌려준다', async () => {
  const { result, rerender } = open('2026-07-10');
  expect(result.current.isPending).toBe(true);
  await waitFor(() =>
    expect(readDates().sort()).toEqual([
      '2026-07-08',
      '2026-07-09',
      '2026-07-10',
      '2026-07-11',
      '2026-07-12',
    ]),
  );
  await waitFor(() => expect(client.isFetching()).toBe(0));

  rerender({ d: '2026-07-12' });
  expect(result.current.isPending).toBe(false);
  expect(result.current.data?.stays[0].id).toBe(12);
});

it('오늘을 볼 때 미래 날짜는 읽지 않는다', async () => {
  const today = todayStr();
  open(today);
  await waitFor(() => expect(readDates()).toHaveLength(3));
  await waitFor(() => expect(client.isFetching()).toBe(0));
  expect(readDates().sort()).toEqual([addDaysStr(today, -2), addDaysStr(today, -1), today]);
});

it('기록이 바뀌어 invalidate되면 미리 읽은 날도 다시 읽는다', async () => {
  open('2026-07-10');
  await waitFor(() => expect(readDates()).toHaveLength(5));
  await waitFor(() => expect(client.isFetching()).toBe(0));
  vi.mocked(getStaysByDate).mockClear();

  await act(() => client.invalidateQueries({ queryKey: [TIMELINE] }));
  await waitFor(() => expect(readDates()).toHaveLength(5));
});
