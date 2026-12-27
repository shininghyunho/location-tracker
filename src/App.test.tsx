// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Capacitor } from '@capacitor/core';
import { AuthorizationStatus } from '@transistorsoft/background-geolocation-types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { importTimeline } from './features/import/importTimeline';
import type { ImportProgress, ImportResult } from './features/import/importTimeline';
import { fmtDateWithDay, todayStr, addDaysStr } from './lib/date';

// 기기 기능(위치 수집·뒤로가기·업데이트 확인)과 지도만 대체하고, 나머지 화면은 실제 코드로 띄운다
const h = vi.hoisted(() => ({
  collector: {
    isCollecting: false,
    error: null as string | null,
    permStatus: null as number | null,
    start: vi.fn(async () => {}),
    stop: vi.fn(async () => {}),
  },
  update: { proposal: null as { current: string; latest: string } | null, dismiss: vi.fn() },
  back: null as (() => void) | null,
  minimize: vi.fn(),
}));

vi.mock('./features/collector/useCollector', () => ({ useCollector: () => h.collector }));
vi.mock('./features/cleanup/useAutoCleanup', () => ({ useAutoCleanup: () => {} }));
vi.mock('./features/update/proposal', () => ({ useUpdateProposal: () => h.update }));
vi.mock('./features/import/importTimeline', () => ({ importTimeline: vi.fn() }));
vi.mock('./features/map/MapView', () => ({
  MapView: (p: { onFootprintTap: (label: string) => void }) => (
    <button type="button" onClick={() => p.onFootprintTap('집')}>
      발자국 원
    </button>
  ),
}));
vi.mock('@capacitor/app', () => ({
  App: {
    addListener: async (name: string, fn: () => void) => {
      if (name === 'backButton') h.back = fn;
      return { remove: async () => {} };
    },
    minimizeApp: h.minimize,
    getInfo: async () => ({ version: '0.0.0' }),
  },
}));

const store = new Map<string, string>();
let client: QueryClient;

beforeEach(() => {
  vi.clearAllMocks();
  store.clear();
  store.set('importHint', 'done');
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
  Object.assign(h.collector, { isCollecting: false, error: null, permStatus: null });
  h.update.proposal = null;
  h.back = null;
  window.alert = vi.fn();
});

afterEach(() => {
  cleanup();
  client.clear();
  vi.restoreAllMocks();
});

async function openApp() {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>,
  );
  await act(async () => {}); // 처음 읽어 오는 데이터와 안내 표시 여부가 반영되게 한다
  return view;
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const tap = (name: string | RegExp) => fireEvent.click(button(name));
const heading = (name: string) => screen.queryByRole('heading', { level: 2, name });
const menuItem = () => screen.queryByRole('button', { name: '내보내기' });

describe('헤더', () => {
  it.each([
    ['○ 수집 꺼짐', '수집 상태'],
    ['장소 검색', '장소 검색'],
    ['통계', '통계'],
  ])('%s 버튼은 %s 화면을 연다', async (name, title) => {
    await openApp();
    expect(heading(title)).toBeNull();
    tap(name);
    expect(heading(title)).not.toBeNull();
  });

  it('수집 중이면 상태 글자가 바뀐다', async () => {
    h.collector.isCollecting = true;
    await openApp();
    expect(button('● 수집 중')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '○ 수집 꺼짐' })).toBeNull();
  });

  it('제목을 누르면 오늘로 돌아온다', async () => {
    await openApp();
    const today = todayStr();
    tap('전날');
    expect(button(fmtDateWithDay(addDaysStr(today, -1)))).toBeTruthy();
    tap('위치트래커');
    expect(button(new RegExp(`^${fmtDateWithDay(today).replace(/[()]/g, '\\$&')}.*오늘`))).toBeTruthy();
  });

  it('발자국으로 연 검색어가 헤더의 검색 버튼으로 다시 열 때 남지 않는다', async () => {
    await openApp();
    tap('발자국 원');
    expect((screen.getByRole('textbox') as HTMLInputElement).value).toBe('집');
    tap('뒤로');
    tap('장소 검색');
    expect((screen.getByRole('textbox') as HTMLInputElement).value).toBe('');
  });
});

describe('메뉴', () => {
  it.each([
    ['가져오기', '구글 타임라인 가져오기'],
    ['내보내기', '데이터 백업'],
    ['저장 용량', '저장 용량'],
    ['테마', '테마'],
    ['앱 정보', '위치트래커'],
  ])('%s 항목은 메뉴를 닫고 %s 화면을 연다', async (name, title) => {
    await openApp();
    tap('메뉴');
    tap(name);
    expect(heading(title)).not.toBeNull();
    expect(menuItem()).toBeNull();
  });

  it('메뉴 버튼을 다시 누르거나 바깥을 누르면 닫힌다', async () => {
    const { container } = await openApp();
    expect(menuItem()).toBeNull();
    tap('메뉴');
    expect(menuItem()).not.toBeNull();
    tap('메뉴');
    expect(menuItem()).toBeNull();

    tap('메뉴');
    fireEvent.click(container.querySelector('header .fixed')!);
    expect(menuItem()).toBeNull();
  });

  it('빨간 점은 메뉴 버튼과 가져오기 항목에 나오고, 가져오기 안내를 열면 사라진다', async () => {
    store.set('importHint', 'show');
    await openApp();
    tap('메뉴 (가져오기 안내 있음)');
    const dot = (el: HTMLElement) => el.querySelector('.bg-red-500');
    expect(dot(button('메뉴 (가져오기 안내 있음)'))).not.toBeNull();
    expect(dot(button('가져오기'))).not.toBeNull();

    tap('가져오기');
    expect(store.get('importHint')).toBe('done');
    tap('메뉴');
    expect(dot(button('메뉴'))).toBeNull();
    expect(dot(button('가져오기'))).toBeNull();
  });
});

describe('권한 안내', () => {
  const WHEN_IN_USE = /‘앱 사용 중에만 허용’ 상태예요/;
  const OFF = /위치 권한이 꺼져 있어/;

  it.each([
    ['앱 사용 중만', AuthorizationStatus.WhenInUse, WHEN_IN_USE],
    ['거부', AuthorizationStatus.Denied, OFF],
    ['제한', AuthorizationStatus.Restricted, OFF],
  ])('%s 상태면 안내하고, 버튼을 누르면 권한을 다시 요청한다', async (_, status, text) => {
    h.collector.permStatus = status;
    await openApp();
    expect(screen.getByText(text)).toBeTruthy();
    tap('권한 다시 요청');
    expect(h.collector.start).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['항상 허용', AuthorizationStatus.Always, false],
    ['아직 묻지 않음', AuthorizationStatus.NotDetermined, false],
    ['아직 못 읽음', null, false],
    ['수집 중 + 앱 사용 중만', AuthorizationStatus.WhenInUse, true],
    ['수집 중 + 거부', AuthorizationStatus.Denied, true],
    ['수집 중 + 제한', AuthorizationStatus.Restricted, true],
  ])('%s 상태면 안내하지 않는다', async (_, permStatus, isCollecting) => {
    Object.assign(h.collector, { permStatus, isCollecting });
    await openApp();
    expect(screen.queryByRole('button', { name: '권한 다시 요청' })).toBeNull();
  });
});

describe('파일 가져오기', () => {
  const pickFile = (container: HTMLElement) =>
    fireEvent.change(container.querySelector('input[type=file]')!, {
      target: { files: [new File(['{}'], '타임라인.json')] },
    });

  it('안내의 마지막 단계에서 파일 선택기를 열고 안내를 닫는다', async () => {
    const { container } = await openApp();
    const click = vi.spyOn(container.querySelector<HTMLInputElement>('input[type=file]')!, 'click');
    tap('메뉴');
    tap('가져오기');
    for (let i = 0; i < 4; i++) tap('다음');
    tap('파일 선택');
    expect(click).toHaveBeenCalledTimes(1);
    expect(heading('구글 타임라인 가져오기')).toBeNull();
  });

  it('가져오는 동안 진행률을 보여 주고 메뉴 항목을 막은 뒤, 끝나면 결과를 알린다', async () => {
    let progress!: (p: ImportProgress) => void;
    let finish!: (r: ImportResult) => void;
    vi.mocked(importTimeline).mockImplementation((_, onProgress) => {
      progress = onProgress;
      return new Promise((resolve) => (finish = resolve));
    });
    const { container } = await openApp();
    pickFile(container);
    act(() => progress({ done: 1, total: 2 }));
    expect(screen.getByText(/가져오는 중… 50%/)).toBeTruthy();
    tap('메뉴');
    expect((button('가져오는 중…') as HTMLButtonElement).disabled).toBe(true);

    await act(async () => finish({ pointCount: 1234, stayCount: 5 }));
    expect(window.alert).toHaveBeenCalledWith('가져오기 완료: 위치 1,234건 · 체류 5건 추가');
    expect(screen.queryByText(/가져오는 중/)).toBeNull();
    expect((button('가져오기') as HTMLButtonElement).disabled).toBe(false);
  });

  it('실패하면 알리고 다시 가져올 수 있게 한다', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(importTimeline).mockRejectedValue(new Error('형식 오류'));
    const { container } = await openApp();
    pickFile(container);
    await waitFor(() =>
      expect(window.alert).toHaveBeenCalledWith('가져오기 실패 — 파일 형식을 확인해주세요'),
    );
    tap('메뉴');
    expect((button('가져오기') as HTMLButtonElement).disabled).toBe(false);
  });
});

describe('안드로이드 뒤로가기', () => {
  // 기기에서만 등록되므로 화면을 띄우는 동안만 기기로 인식하게 한다
  async function openOnDevice() {
    const native = vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await openApp();
    native.mockReturnValue(false);
  }
  const back = () => act(() => h.back!());

  it('열린 메뉴나 시트를 닫고, 열린 것이 없으면 앱을 뒤로 보낸다', async () => {
    await openOnDevice();
    tap('메뉴');
    back();
    expect(menuItem()).toBeNull();
    tap('통계');
    back();
    expect(heading('통계')).toBeNull();
    expect(h.minimize).not.toHaveBeenCalled();
    back();
    expect(h.minimize).toHaveBeenCalledTimes(1);
  });

  it('업데이트 제안은 메뉴를 닫은 뒤에 나오고, 뒤로가기로 미룰 수 있다', async () => {
    h.update.proposal = { current: '0.9.0', latest: '0.9.1' };
    await openOnDevice();
    expect(heading('새 버전이 나왔어요')).not.toBeNull();
    tap('메뉴');
    expect(heading('새 버전이 나왔어요')).toBeNull();
    back();
    expect(h.update.dismiss).not.toHaveBeenCalled();
    expect(within(document.body).queryByText('새 버전이 나왔어요')).not.toBeNull();
    back();
    expect(h.update.dismiss).toHaveBeenCalledTimes(1);
    expect(h.minimize).not.toHaveBeenCalled();
  });
});
