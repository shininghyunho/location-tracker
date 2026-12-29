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

const isOpen = () => screen.queryByText('시간대') !== null;

it.each([
  ['달력의 날짜', '15'],
  ['시간대', '시간대'],
])('펼친 %s를 누르면 접힌다', async (_, text) => {
  await openPlace('카페');
  fireEvent.click(screen.getByText(text));
  expect(isOpen()).toBe(false);
});

it('이름 없는 장소도 시간대를 누르면 접힌다', async () => {
  await openPlace(UNLABELED);
  fireEvent.click(screen.getByText('시간대'));
  expect(isOpen()).toBe(false);
});

it('달을 넘기는 버튼을 누르면 접히지 않고 달만 바뀐다', async () => {
  await openPlace('카페');
  const month = () => screen.getByRole('button', { name: '이전 달' }).nextElementSibling!.textContent;
  const before = month();
  fireEvent.click(screen.getByRole('button', { name: '이전 달' }));
  await act(async () => {});
  expect(isOpen()).toBe(true);
  expect(month()).not.toBe(before);
});
