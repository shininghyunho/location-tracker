// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Stay } from '../../db/stays';
import { countStaysByLabel, updateStayLabel } from '../../db/labels';
import { LabelSheet } from './LabelSheet';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@capacitor/core', () => ({ CapacitorHttp: { get } }));
vi.mock('../../db/labels', () => ({
  countStaysByLabel: vi.fn(async () => 0),
  getAllLabels: vi.fn(async () => []),
  relabelByName: vi.fn(),
  updateStayLabel: vi.fn(),
}));
vi.mock('./nearestLabel', () => ({
  getNearbyLabels: vi.fn(async () => []),
  relabelNearbyUnlabeled: vi.fn(),
}));

const stay = { id: 1, lat: 37.5, lng: 127, label: null } as unknown as Stay;
const onClose = vi.fn();
const setItem = vi.fn();

const openSheet = (at: Stay = stay) => {
  cleanup();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LabelSheet stay={at} onClose={onClose} />
    </QueryClientProvider>,
  );
};
const suggestButton = () => screen.queryByRole('button', { name: '주변 장소 추천' });
const tapSuggest = () => fireEvent.click(suggestButton()!);

async function expectCanSaveTypedName() {
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '회사' } });
  fireEvent.click(screen.getByRole('button', { name: '저장' }));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(updateStayLabel).toHaveBeenCalledWith(1, '회사');
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 29, 12) });
  vi.stubEnv('VITE_KAKAO_REST_KEY', 'test-key');
  const store = new Map<string, string>();
  setItem.mockReset().mockImplementation((k: string, v: string) => void store.set(k, v));
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem });
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(console, 'error').mockImplementation(() => {});
  get.mockReset().mockResolvedValue({ status: 200, data: { documents: [] } });
  onClose.mockReset();
  vi.mocked(updateStayLabel).mockReset();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('장소 이름 창의 주변 장소 추천', () => {
  it('버튼을 누르기 전에는 카카오를 호출하지 않는다', () => {
    openSheet();
    expect(suggestButton()).not.toBeNull();
    expect(get).not.toHaveBeenCalled();
  });

  it('키가 없으면 버튼이 없고, 이름은 저장할 수 있다', async () => {
    vi.stubEnv('VITE_KAKAO_REST_KEY', '');
    openSheet();
    expect(suggestButton()).toBeNull();
    await expectCanSaveTypedName();
  });

  it('해외 장소에는 버튼이 없고, 이름은 저장할 수 있다', async () => {
    openSheet({ ...stay, lat: 33.59, lng: 130.4 });
    expect(suggestButton()).toBeNull();
    await expectCanSaveTypedName();
    expect(get).not.toHaveBeenCalled();
  });

  it('오늘 한도를 다 썼으면 버튼을 숨기고, 날짜가 바뀌면 다시 보여준다', () => {
    localStorage.setItem(
      'kakaoSuggestQuota',
      JSON.stringify({ date: '2026-12-29', used: 500, blocked: false }),
    );
    openSheet();
    expect(suggestButton()).toBeNull();

    vi.setSystemTime(new Date(2026, 11, 30, 12));
    openSheet();
    expect(suggestButton()).not.toBeNull();
  });

  it.each([
    [401, /설정에 문제/],
    [403, /설정에 문제/],
    [429, /한도를 다 썼어요/],
  ])('%i 응답은 이유를 알리고, 그날 다시 열면 버튼을 숨긴다', async (status, message) => {
    get.mockResolvedValue({ status, data: {} });
    openSheet();
    tapSuggest();
    await screen.findByText(message);

    openSheet();
    expect(suggestButton()).toBeNull();
    await expectCanSaveTypedName();

    vi.setSystemTime(new Date(2026, 11, 30, 12));
    openSheet();
    expect(suggestButton()).not.toBeNull();
  });

  it('인터넷 연결 오류로는 버튼을 숨기지 않는다', async () => {
    get.mockRejectedValue(new Error('offline'));
    openSheet();
    tapSuggest();
    await screen.findByText(/네트워크 오류/);

    openSheet();
    expect(suggestButton()).not.toBeNull();
  });

  it('예외가 나도 찾는 중 상태를 끝내고 오류를 알리며, 이름은 저장할 수 있다', async () => {
    setItem.mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    openSheet();
    tapSuggest();
    await screen.findByText(/추천을 가져오지 못했어요. 이름을 직접/);
    expect(screen.queryByText('주변 장소 찾는 중…')).toBeNull();
    await expectCanSaveTypedName();
  });
});

describe('장소 이름 저장 실패', () => {
  it.each([
    ['같은 이름 확인', () => vi.mocked(countStaysByLabel).mockRejectedValueOnce(new Error('db'))],
    ['저장', () => vi.mocked(updateStayLabel).mockRejectedValueOnce(new Error('db'))],
  ])('%s에 실패하면 창을 닫지 않고 다시 저장할 수 있다', async (_, failOnce) => {
    failOnce();
    openSheet();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '회사' } });
    fireEvent.click(screen.getByRole('button', { name: '저장' }));
    await waitFor(() => expect(console.error).toHaveBeenCalled());
    expect(onClose).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(screen.getByRole<HTMLButtonElement>('button', { name: '저장' }).disabled).toBe(false),
    );
    await expectCanSaveTypedName();
  });
});

describe('장소 이름 수정 범위 안내', () => {
  const named = { ...stay, label: '회사' } as Stay;
  const notice = () => screen.queryByText(/함께 바뀌어요/);
  const type = (value: string) =>
    fireEvent.change(screen.getByRole('textbox'), { target: { value } });

  it('같은 이름의 기록이 2개 이상이면 함께 바뀐다고 알린다', async () => {
    vi.mocked(countStaysByLabel).mockResolvedValueOnce(2);
    openSheet(named);
    await screen.findByText('방문 2건이 함께 바뀌어요');
    expect(countStaysByLabel).toHaveBeenLastCalledWith('회사');
  });

  it('이름을 고치면 바뀌기 전후 이름을 보여주고, 비우면 안내를 숨긴다', async () => {
    vi.mocked(countStaysByLabel).mockResolvedValueOnce(12);
    openSheet(named);
    await screen.findByText('방문 12건이 함께 바뀌어요');
    expect(screen.queryByText('→')).toBeNull();

    type('본사');
    expect(screen.getByText('→').parentElement!.textContent).toBe("'회사' → '본사'");

    type('');
    expect(notice()).toBeNull();
  });

  it('이 기록만 쓰는 이름이면 알리지 않는다', async () => {
    vi.mocked(countStaysByLabel).mockClear().mockResolvedValueOnce(1);
    openSheet(named);
    await waitFor(() => expect(countStaysByLabel).toHaveBeenCalled());
    expect(notice()).toBeNull();
  });

  it('이름이 없는 장소에는 알리지 않고 개수도 세지 않는다', () => {
    vi.mocked(countStaysByLabel).mockClear();
    openSheet();
    expect(notice()).toBeNull();
    expect(countStaysByLabel).not.toHaveBeenCalled();
  });
});
