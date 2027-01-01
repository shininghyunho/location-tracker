// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Stay } from '../../db/stays';
import { buildDayHistory } from './dayHistory';
import { PeriodStats } from './PeriodStats';

// 달력이 어느 달을 묻는지로 기준 날짜가 제대로 넘어갔는지 본다
vi.mock('../../db/labels', () => ({
  getVisitDaysByLabel: vi.fn(async (_label: string, fromDate: string) =>
    fromDate.startsWith('2026-11') ? ['2026-11-30'] : fromDate.startsWith('2027-01') ? ['2027-01-01'] : [],
  ),
}));

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const stay: Stay = {
  id: 1,
  start_ts: '2026-11-30T00:00:00.000+09:00',
  end_ts: '2026-11-30T12:00:00.000+09:00',
  lat: 37.5665,
  lng: 126.978,
  label: '집',
  source: 'collector',
  deleted: 0,
};

async function openWeek(visit: Stay, anchor: string) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PeriodStats
        history={buildDayHistory([visit])}
        unit="week"
        anchor={anchor}
        today="2027-01-01"
      />
    </QueryClientProvider>,
  );
  const placeButton = screen
    .getAllByText('집')
    .map((el) => el.closest('button'))
    .find((b) => b?.hasAttribute('aria-expanded'))!;
  fireEvent.click(placeButton);
  await act(async () => {});
}

it('지난 주 통계에서 장소를 펼치면 그 주가 든 달의 달력이 나온다', async () => {
  await openWeek(stay, '2026-11-30');
  expect(screen.getByText('2026-11')).toBeTruthy();
  expect(await screen.findByText('이달 1일 방문 · 최고 1일 연속')).toBeTruthy();
});

it('두 달에 걸친 주는 그 장소를 마지막으로 방문한 달의 달력이 나온다', async () => {
  const newYear = {
    ...stay,
    start_ts: '2027-01-01T00:00:00.000+09:00',
    end_ts: '2027-01-01T12:00:00.000+09:00',
  };
  await openWeek(newYear, '2026-12-28');
  expect(screen.getByText('2027-01')).toBeTruthy();
  expect(await screen.findByText('이달 1일 방문 · 최고 1일 연속')).toBeTruthy();
});
