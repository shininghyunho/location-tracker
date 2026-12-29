// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { UNLABELED } from './computeStats';
import { PlaceList } from './PlaceList';

vi.mock('../../db/labels', () => ({ getVisitDaysByLabel: vi.fn(async () => []) }));

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function openPlace(key: string) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PlaceList
        places={[{ key, durationMs: 3_600_000, visitCount: 1 }]}
        barBy="durationMs"
        colorOf={() => ''}
        detail={() => <p>시간대</p>}
        empty=""
      />
    </QueryClientProvider>,
  );
  expect(screen.getByText('눌러서 방문한 날과 시간대 보기')).toBeTruthy();
  fireEvent.click(screen.getByRole('button'));
  await act(async () => {});
}

it('장소를 펼치면 방문한 날 달력이 시간대보다 먼저 나온다', async () => {
  await openPlace('카페');
  const calendar = screen.getByRole('button', { name: '이전 달' });
  expect(calendar.compareDocumentPosition(screen.getByText('시간대'))).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING,
  );
});

it('이름 없는 장소는 시간대만 나온다', async () => {
  await openPlace(UNLABELED);
  expect(screen.getByText('시간대')).toBeTruthy();
  expect(screen.queryByRole('button', { name: '이전 달' })).toBeNull();
});
