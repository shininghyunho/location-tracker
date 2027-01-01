// @vitest-environment jsdom
import { notifyManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getPlaceVisitDays } from './placeVisitDays';
import { getStaysByRange } from '../../db/stays';
import type { Stay } from '../../db/stays';
import { todayStr } from '../../lib/date';
import { PlaceCalendar } from './PlaceCalendar';
import { StatsPanel } from './StatsPanel';

vi.mock('../../db/stays', () => ({ getStaysByRange: vi.fn() }));
vi.mock('./placeVisitDays', () => ({ getPlaceVisitDays: vi.fn() }));

// 조회 결과를 화면에 알리는 일은 기본이 setTimeout이라 finish의 setTimeout과 순서가 엇갈릴 수 있다.
// 마이크로태스크로 바꿔 finish가 끝나면 항상 화면에 반영돼 있게 한다
notifyManager.setScheduler(queueMicrotask);

// 조회를 붙잡아 두고, 테스트가 정한 순서로 끝낸다
let pending: Map<string, (rows: unknown[]) => void>;
let client: QueryClient;
const hold = (key: string) => new Promise<never[]>((r) => pending.set(key, r as (rows: unknown[]) => void));
const finish = (key: string, rows: unknown[]) =>
  act(async () => {
    pending.get(key)!(rows);
    await new Promise((r) => setTimeout(r, 0));
  });

beforeEach(() => {
  pending = new Map();
  client = new QueryClient();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
  vi.mocked(getStaysByRange).mockImplementation((from) => hold(from.slice(0, 4)));
  vi.mocked(getPlaceVisitDays).mockImplementation((_, from) => hold(from.slice(0, 7)));
});
afterEach(() => {
  cleanup();
  client.clear();
  vi.unstubAllGlobals();
});

const year = Number(todayStr().slice(0, 4));
const NO_STAYS = '이 기간의 체류 기록이 없습니다';
const NO_STAYS_YET = '한 곳에 10분 이상 머물고 이동하면 통계가 시작돼요';
const openYear = async () => {
  render(
    <QueryClientProvider client={client}>
      <StatsPanel hints={[]} onSeen={() => {}} />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: '연' }));
  await act(async () => {});
};

it('연 통계: 작년 기록만 먼저 읽힌 동안에는 기록이 없다고 하지 않는다', async () => {
  await openYear();
  await finish(String(year - 1), []);
  expect(screen.queryByText(NO_STAYS)).toBeNull();

  const stay: Stay = {
    id: 1,
    start_ts: `${year}-01-01T09:00:00.000+09:00`,
    end_ts: `${year}-01-01T10:00:00.000+09:00`,
    lat: 37.1,
    lng: 127.1,
    label: '카페',
    source: 'import',
    deleted: 0,
  };
  await finish(String(year), [stay]);
  expect(screen.queryByText(NO_STAYS)).toBeNull();
  expect(screen.getAllByText(/카페/).length).toBeGreaterThan(0);
});

it.each([
  ['일', '이 날짜의 체류 기록이 없습니다'],
  ['주', NO_STAYS],
  ['월', NO_STAYS],
  ['연', NO_STAYS],
])('%s 통계: 진행 중인 기간은 시작 조건을, 지난 기간은 기록이 없다고 알린다', async (unit, past) => {
  vi.mocked(getStaysByRange).mockResolvedValue([]);
  render(
    <QueryClientProvider client={client}>
      <StatsPanel hints={[]} onSeen={() => {}} />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: unit }));
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
  expect(screen.getByText(NO_STAYS_YET)).toBeTruthy();
  expect(screen.queryByText(past)).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^이전 `) }));
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
  expect(screen.getByText(past)).toBeTruthy();
  expect(screen.queryByText(NO_STAYS_YET)).toBeNull();
});

it('방문 달력: 달을 넘겨 읽는 동안에는 방문이 없다고 하지 않는다', async () => {
  render(
    <QueryClientProvider client={client}>
      <PlaceCalendar label="카페" date="2026-07-10" />
    </QueryClientProvider>,
  );
  await finish('2026-07', ['2026-07-03']);
  expect(screen.getByText(/이달 1일 방문/)).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: '이전 달' }));
  expect(screen.queryByText('이달 방문 없음')).toBeNull();
  await finish('2026-06', []);
  expect(screen.getByText('이달 방문 없음')).toBeTruthy();
});
