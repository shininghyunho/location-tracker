// @vitest-environment jsdom
import { existsSync } from 'node:fs';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Capacitor } from '@capacitor/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import type { LocationPermission } from './features/collector/collectorPlugin';
import { importTimeline } from './features/import/importTimeline';
import type { ImportProgress, ImportResult } from './features/import/importTimeline';
import type { MapView } from './features/map/MapView';
import { updateStayLabel } from './db/labels';
import { deletePoints, getAllPoints, insertPoint } from './db/points';
import { deleteStay, getAllStays, insertStay } from './db/stays';
import { fmtDateWithDay, todayStr, addDaysStr } from './lib/date';
import { toLocalIso } from './lib/localIso';
import { TIMELINE } from './lib/queryKeys';
import { LANGUAGES, setLanguageChoice } from './i18n';

type MapProps = Parameters<typeof MapView>[0];

// 기기 기능(위치 수집·뒤로가기·업데이트 확인)과 지도만 대체하고, 나머지 화면은 실제 코드로 띄운다
const h = vi.hoisted(() => ({
  collector: {
    isCollecting: false,
    error: null as string | null,
    permStatus: null as LocationPermission | null,
    batteryExempt: null as boolean | null,
    start: vi.fn(async () => false),
    requestBatteryExemption: vi.fn(async () => {}),
    stop: vi.fn(async () => {}),
  },
  update: { proposal: null as { current: string; latest: string } | null, dismiss: vi.fn() },
  back: null as (() => void) | null,
  minimize: vi.fn(),
  map: null as MapProps | null, // 지도에 마지막으로 넘긴 값
}));

vi.mock('./features/collector/useCollector', () => ({ useCollector: () => h.collector }));
vi.mock('./features/cleanup/useAutoCleanup', () => ({ useAutoCleanup: () => {} }));
vi.mock('./features/update/proposal', () => ({ useUpdateProposal: () => h.update }));
vi.mock('./features/import/importTimeline', () => ({ importTimeline: vi.fn() }));
vi.mock('./features/map/MapView', () => ({
  MapView: (p: MapProps) => {
    h.map = p;
    return null;
  },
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
  // jsdom에는 크기 변화를 감지하는 기능이 없다
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  Object.assign(h.collector, { isCollecting: false, error: null, permStatus: null, batteryExempt: null });
  h.update.proposal = null;
  h.back = null;
  window.alert = vi.fn();
});

afterEach(() => {
  cleanup();
  client.clear();
  vi.restoreAllMocks();
});

// 테스트 환경에는 Tailwind CSS가 없어, 숨긴 화면을 구분하는 데 필요한 규칙만 넣는다
const style = document.createElement('style');
style.textContent = '.invisible { visibility: hidden }';
document.head.append(style);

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
// 보이지 않는 화면의 제목은 검색되지 않으므로 지금 보이는 화면이 무엇인지 알 수 있다
const page = () => screen.getByRole('heading', { level: 1 }).textContent;
const nav = () => screen.getByRole('navigation');
const tab = (name: string | RegExp) => within(nav()).getByRole('button', { name });
const openTab = (name: string | RegExp) => fireEvent.click(tab(name));
const dot = (el: HTMLElement) => el.querySelector('.bg-red-500');

describe('헤더', () => {
  it('앱 이름과 수집 상태 버튼만 있고, 상태 버튼은 수집 상태 시트를 연다', async () => {
    await openApp();
    const names = within(screen.getByRole('banner')).getAllByRole('button').map((b) => b.textContent);
    expect(names).toEqual(['위치트래커', '○ 수집 꺼짐']);
    tap('○ 수집 꺼짐');
    expect(heading('수집 상태')).not.toBeNull();
  });

  it('앱 이름 왼쪽에 로고가 있다', async () => {
    await openApp();
    const title = screen.getByRole('button', { name: '위치트래커' });
    const logo = title.firstElementChild;
    expect(logo?.getAttribute('src')).toBe('/favicon.svg');
    expect(logo?.nextSibling?.textContent).toBe('위치트래커');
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
});

describe('바텀 네비게이션바', () => {
  it('왼쪽으로 쓸면 다음 화면, 오른쪽으로 쓸면 이전 화면으로 가고 양 끝은 이어진다', async () => {
    await openApp();
    const nav = screen.getByRole('navigation');
    const swipe = (dx: number) => {
      fireEvent.touchStart(nav, { changedTouches: [{ clientX: 200, clientY: 0 }] });
      fireEvent.touchEnd(nav, { changedTouches: [{ clientX: 200 + dx, clientY: 0 }] });
    };
    for (const name of ['통계', '장소 검색', '설정', '위치트래커']) {
      swipe(-80);
      expect(page()).toBe(name);
    }
    swipe(80);
    expect(page()).toBe('설정');
    swipe(20); // 짧은 움직임은 무시한다
    expect(page()).toBe('설정');
  });

  it('홈·통계·검색·설정 순서이고 누른 탭의 화면만 보인다', async () => {
    await openApp();
    expect(within(nav()).getAllByRole('button').map((b) => b.textContent)).toEqual([
      '홈',
      '통계',
      '검색',
      '설정',
    ]);
    for (const [name, title] of [
      ['통계', '통계'],
      ['검색', '장소 검색'],
      ['설정', '설정'],
      ['홈', '위치트래커'],
    ]) {
      openTab(name);
      expect(page()).toBe(title);
      const current = within(nav())
        .getAllByRole('button')
        .filter((b) => b.getAttribute('aria-current') === 'page');
      expect(current).toEqual([tab(name)]);
    }
  });

  it('스크롤 칸 밖에 있어 목록과 겹치지 않는다', async () => {
    await openApp();
    expect(screen.getByRole('main').contains(nav())).toBe(false);
    expect(screen.getByRole('main').nextElementSibling).toBe(nav());
  });

  it('다른 탭에 다녀와도 홈에서 보던 날짜가 남는다', async () => {
    await openApp();
    const yesterday = fmtDateWithDay(addDaysStr(todayStr(), -1));
    tap('전날');
    openTab('통계');
    openTab('홈');
    expect(button(yesterday)).toBeTruthy();
  });

  it('검색 탭을 떠났다가 다시 열면 검색어가 비워진다', async () => {
    const query = () => (screen.getByRole('textbox') as HTMLInputElement).value;
    await openApp();
    openTab('검색');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '집' } });
    expect(query()).toBe('집');
    openTab('홈');
    openTab('검색');
    expect(query()).toBe('');
  });

  it('검색의 방문 횟수는 목록과 장소 상세 모두 10분 이내로 비운 것을 1회로 센다', async () => {
    const ids: number[] = [];
    for (const [start, end] of [
      ['09:00', '10:00'],
      ['10:06', '11:00'],
      ['12:00', '13:00'],
    ]) {
      ids.push(
        await insertStay({
          start_ts: `2026-05-01T${start}:00+09:00`,
          end_ts: `2026-05-01T${end}:00+09:00`,
          lat: 37.4,
          lng: 127,
          label: '도서관',
          source: 'collector',
        }),
      );
    }
    await openApp();
    openTab('검색');
    fireEvent.click(await screen.findByRole('button', { name: '도서관2회' }));
    expect(await screen.findByText(/^방문 2회 · 총 3시간/)).toBeTruthy();
    for (const id of ids) await deleteStay(id);
  });
});

describe('설정', () => {
  it.each([
    ['가져오기', '구글 타임라인 가져오기'],
    ['내보내기', '데이터 백업'],
    ['저장 용량', '저장 용량'],
    ['테마', '테마'],
    ['버그 신고', '어떤 문제인가요?'],
    ['앱 정보', '위치트래커'],
  ])('%s 항목은 %s 시트를 연다', async (name, title) => {
    await openApp();
    openTab('설정');
    tap(name);
    expect(heading(title)).not.toBeNull();
  });

  it('내보내기 시트는 닫기 버튼으로 닫힌다', async () => {
    await openApp();
    openTab('설정');
    tap('내보내기');
    tap('닫기');
    expect(heading('데이터 백업')).toBeNull();
  });

  it.each([1, 2, 3, 4, 5])('가져오기 안내는 %i단계에서 닫기 버튼으로 닫힌다', async (step) => {
    await openApp();
    openTab('설정');
    tap('가져오기');
    for (let i = 1; i < step; i++) tap('다음');
    expect(screen.getByText(`${step}/5`)).toBeTruthy();
    tap('닫기');
    expect(heading('구글 타임라인 가져오기')).toBeNull();
  });

  it('빨간 점은 설정 탭과 가져오기 항목에 나오고, 가져오기 안내를 열면 사라진다', async () => {
    store.set('importHint', 'show');
    await openApp();
    expect(dot(tab('설정 (가져오기 안내 있음)'))).not.toBeNull();
    openTab('설정 (가져오기 안내 있음)');
    expect(dot(button('가져오기 (새 안내 있음)'))).not.toBeNull();

    tap('가져오기 (새 안내 있음)');
    expect(store.get('importHint')).toBe('done');
    expect(dot(button('가져오기'))).toBeNull();
  });
});

describe('2단계 빨간 점', () => {
  const features = () => JSON.parse(store.get('featureHints') ?? 'null');
  const startStage2 = async () => {
    store.set('importHint', 'show');
    await openApp();
    openTab(/^설정/);
    tap(/^가져오기/);
    tap('닫기');
  };

  it('첫 설치 사용자가 가져오기 안내를 열면 시작한다', async () => {
    await startStage2();
    expect(dot(tab('통계 (안 본 통계 있음)'))).not.toBeNull();
    expect(dot(tab('설정 (새 안내 있음)'))).not.toBeNull();
  });

  it('기존 사용자는 가져오기 안내를 열어도 시작하지 않는다', async () => {
    await openApp();
    openTab('설정');
    tap('가져오기');
    expect(features()).toBeNull();
    expect(nav().querySelector('.bg-red-500')).toBeNull();
  });

  it('테마와 앱 정보는 설명과 함께 표시하고, 각각 열면 사라진다', async () => {
    await startStage2();
    expect(screen.getByText('밝은 화면과 어두운 화면 고르기')).toBeTruthy();
    tap(/^테마/);
    tap('닫기');
    expect(dot(button('테마'))).toBeNull();
    expect(screen.queryByText('밝은 화면과 어두운 화면 고르기')).toBeNull();
    expect(dot(tab('설정 (새 안내 있음)'))).not.toBeNull();
    tap(/^앱 정보/);
    expect(dot(tab('설정'))).toBeNull();
  });

  it('통계는 열어 본 일·주·월·연만 사라지고, 모두 보면 탭의 점도 사라진다', async () => {
    await startStage2();
    openTab(/^통계/);
    expect(screen.getByText('일·월·연 통계도 볼 수 있어요.')).toBeTruthy();
    tap(/^일 \(/);
    expect(screen.getByText('월·연 통계도 볼 수 있어요.')).toBeTruthy();
    tap(/^월 \(/);
    tap(/^연 \(/);
    expect(screen.queryByText(/통계도 볼 수 있어요/)).toBeNull();
    expect(dot(tab('통계'))).toBeNull();
    expect(features()).toEqual(['theme', 'about', 'unnamed']);
  });

  it('이름 없는 장소는 첫 카드에만 표시하고, 수정을 누르면 사라진다', async () => {
    const today = todayStr();
    const at = (time: string) => `${addDaysStr(today, -1)}T${time}:00.000+09:00`;
    const ids = [
      await insertStay({ start_ts: at('09:00'), end_ts: at('10:00'), lat: 37.1, lng: 127.1, label: null, source: 'import' }),
      await insertStay({ start_ts: at('12:00'), end_ts: at('13:00'), lat: 37.2, lng: 127.2, label: null, source: 'import' }),
    ];
    store.set('featureHints', '["unnamed"]');
    await openApp();
    tap('전날');
    await waitFor(() => expect(screen.getAllByText('이름 없는 장소')).toHaveLength(2));
    const cards = within(screen.getByRole('main')).getAllByRole('listitem');
    expect(cards.map((c) => dot(c) !== null)).toEqual([true, false]);

    // 펼치면 안내 문구가 사라지고 점은 수정 버튼으로 옮겨 간다
    fireEvent.click(cards[0]);
    expect(screen.queryByText('눌러서 이름 붙이기')).toBeNull();
    const edit = within(cards[0]).getByRole('button', { name: /^수정/ });
    expect(dot(edit)).not.toBeNull();
    fireEvent.click(edit);
    expect(features()).toEqual([]);
    expect(screen.getByRole('main').querySelector('.bg-red-500')).toBeNull();
    for (const id of ids) await deleteStay(id);
  });

  it('저장값이 깨져 있으면 표시하지 않는다', async () => {
    store.set('featureHints', '{깨짐');
    await openApp();
    expect(nav().querySelector('.bg-red-500')).toBeNull();
  });
});

describe('권한 안내', () => {
  const WHEN_IN_USE = /‘앱 사용 중에만 허용’ 상태예요/;
  const OFF = /위치 권한이 꺼져 있어/;
  const DISCLOSURE = '앱을 쓰지 않을 때도 위치를 기록할까요?';

  it.each<[string, LocationPermission, RegExp]>([
    ['앱 사용 중만', 'whenInUse', WHEN_IN_USE],
    ['거부', 'denied', OFF],
  ])('%s 상태면 안내하고, 버튼을 누르면 사전 고지에 동의한 뒤 권한을 다시 요청한다', async (_, status, text) => {
    h.collector.permStatus = status;
    await openApp();
    expect(screen.getByText(text)).toBeTruthy();
    tap('권한 다시 요청');
    expect(heading(DISCLOSURE)).not.toBeNull();
    expect(h.collector.start).not.toHaveBeenCalled();
    tap('동의하고 계속');
    expect(h.collector.start).toHaveBeenCalledTimes(1);
    expect(heading(DISCLOSURE)).toBeNull();
  });

  it('사전 고지는 심사에 필요한 내용을 담고, 거절하거나 바깥을 누르면 권한을 묻지 않는다', async () => {
    h.collector.permStatus = 'notDetermined';
    await openApp();
    const open = () => {
      tap('○ 수집 꺼짐');
      tap('수집 시작');
      return heading(DISCLOSURE)!.parentElement!;
    };
    const text = open().textContent;
    expect(text).toContain('앱이 닫혀 있거나 사용 중이 아닐 때도 위치 데이터를 수집');
    // 백그라운드 위치를 쓰는 기능은 모두 적어야 한다
    for (const feature of ['이동 경로', '머문 곳', '통계', '위젯']) expect(text).toContain(feature);
    tap('동의 안 함');
    expect(heading(DISCLOSURE)).toBeNull();
    fireEvent.click(open().parentElement!);
    expect(heading(DISCLOSURE)).toBeNull();
    expect(h.collector.start).not.toHaveBeenCalled();
  });

  it.each<[string, LocationPermission | null, boolean]>([
    ['항상 허용', 'always', false],
    ['아직 묻지 않음', 'notDetermined', false],
    ['아직 못 읽음', null, false],
    ['수집 중 + 앱 사용 중만', 'whenInUse', true],
    ['수집 중 + 거부', 'denied', true],
  ])('%s 상태면 안내하지 않는다', async (_, permStatus, isCollecting) => {
    Object.assign(h.collector, { permStatus, isCollecting });
    await openApp();
    expect(screen.queryByRole('button', { name: '권한 다시 요청' })).toBeNull();
  });
});

describe('앱 정보', () => {
  it.each([
    ['GitHub용 앱에는 업데이트 버튼이 있다', true],
    ['스토어용 앱에는 업데이트 버튼이 없고 버전만 나온다', false],
  ])('%s', async (_, hasUpdate) => {
    const available = vi
      .spyOn(Capacitor, 'isPluginAvailable')
      .mockImplementation((name) => name === 'AppUpdate' && hasUpdate);
    await openApp();
    openTab('설정');
    tap('앱 정보');
    await waitFor(() => expect(screen.getByText('버전 0.0.0')).toBeTruthy());
    expect(screen.queryByRole('button', { name: /업데이트/ }) !== null).toBe(hasUpdate);
    available.mockRestore();
  });

  it('개인정보처리방침 링크는 저장소에 있는 문서를 가리킨다', async () => {
    await openApp();
    openTab('설정');
    tap('앱 정보');
    const { href } = screen.getByRole<HTMLAnchorElement>('link', { name: '개인정보처리방침' });
    const path = decodeURIComponent(href.split('/blob/main/')[1]);
    expect(existsSync(path)).toBe(true);
    // 다른 언어의 문서도 모두 있어야 한다
    for (const { messages } of Object.values(LANGUAGES)) {
      expect(existsSync(`docs/${messages.about.privacyFile}`)).toBe(true);
    }
  });

  it('외부 라이브러리 라이선스는 이름을 눌러 전문을 보고, 닫으면 앱 정보로 돌아온다', async () => {
    const files: Record<string, unknown> = {
      '/licenses.json': [{ name: 'react', version: '18.3.1', identifier: 'MIT', text: 'React 라이선스 전문' }],
    };
    vi.stubGlobal('fetch', async (path: string) => ({ ok: path in files, json: async () => files[path] }));
    await openApp();
    openTab('설정');
    tap('앱 정보');
    tap('외부 라이브러리 라이선스');
    const row = await screen.findByRole('button', { name: /^react/ });
    expect(screen.queryByText('React 라이선스 전문')).toBeNull();
    fireEvent.click(row);
    expect(screen.getByText('React 라이선스 전문')).toBeTruthy();
    tap('닫기');
    expect(heading('위치트래커')).toBeTruthy();
    expect(heading('외부 라이브러리 라이선스')).toBeNull();
  });

  it('라이선스 목록을 읽지 못하면 알린다', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: false, status: 404 }));
    await openApp();
    openTab('설정');
    tap('앱 정보');
    tap('외부 라이브러리 라이선스');
    expect((await screen.findByRole('alert')).textContent).toBe('목록을 불러오지 못했어요.');
  });
});

describe('배터리 최적화 제외 안내', () => {
  const TITLE = '기록이 끊기지 않게 해 주세요';

  it('앱을 열 때는 묻지 않고, 수집을 켜면 설명한 뒤 계속을 눌러야 요청한다', async () => {
    Object.assign(h.collector, { permStatus: 'always', batteryExempt: false });
    h.collector.start.mockResolvedValueOnce(true);
    await openApp();
    expect(heading(TITLE)).toBeNull();
    tap('○ 수집 꺼짐');
    tap('수집 시작');
    await waitFor(() => expect(heading(TITLE)).not.toBeNull());
    expect(h.collector.requestBatteryExemption).not.toHaveBeenCalled();
    tap('계속');
    expect(h.collector.requestBatteryExemption).toHaveBeenCalledTimes(1);
    expect(heading(TITLE)).toBeNull();
  });

  it('나중에를 누르면 요청하지 않고, 수집 상태에서 다시 설정할 수 있다', async () => {
    Object.assign(h.collector, { isCollecting: true, permStatus: 'always', batteryExempt: false });
    await openApp();
    tap('● 수집 중');
    tap('끊기지 않게 설정');
    tap('나중에');
    expect(heading(TITLE)).toBeNull();
    expect(h.collector.requestBatteryExemption).not.toHaveBeenCalled();
  });

  it('이미 제외됐으면 수집을 켜도 묻지 않는다', async () => {
    Object.assign(h.collector, { permStatus: 'always', batteryExempt: true });
    await openApp();
    tap('○ 수집 꺼짐');
    tap('수집 시작');
    await act(async () => {});
    expect(heading(TITLE)).toBeNull();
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
    openTab('설정');
    tap('가져오기');
    for (let i = 0; i < 4; i++) tap('다음');
    tap('파일 선택');
    expect(click).toHaveBeenCalledTimes(1);
    expect(heading('구글 타임라인 가져오기')).toBeNull();
  });

  it('가져오는 동안 진행률을 홈과 설정에 보여 주고 다시 가져오기를 막은 뒤, 끝나면 결과를 알린다', async () => {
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
    openTab('설정');
    expect((button('가져오는 중… 50%') as HTMLButtonElement).disabled).toBe(true);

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
    openTab('설정');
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

  it('시트를 닫고, 다른 탭이면 홈으로 가고, 홈이면 앱을 뒤로 보낸다', async () => {
    await openOnDevice();
    openTab('설정');
    tap('테마');
    back();
    expect(heading('테마')).toBeNull();
    expect(page()).toBe('설정');
    back();
    expect(page()).toBe('위치트래커');
    expect(h.minimize).not.toHaveBeenCalled();
    back();
    expect(h.minimize).toHaveBeenCalledTimes(1);
  });

  it('라이선스 화면에서는 앱 정보로 돌아간다', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => [] }));
    await openOnDevice();
    openTab('설정');
    tap('앱 정보');
    tap('외부 라이브러리 라이선스');
    expect(heading('외부 라이브러리 라이선스')).toBeTruthy();
    back();
    expect(heading('위치트래커')).toBeTruthy();
    back();
    expect(heading('위치트래커')).toBeNull();
    expect(page()).toBe('설정');
  });

  it('업데이트 제안은 홈에서만 나오고, 뒤로가기로 미룰 수 있다', async () => {
    h.update.proposal = { current: '0.9.0', latest: '0.9.1' };
    await openOnDevice();
    expect(heading('새 버전이 나왔어요')).not.toBeNull();
    openTab('설정');
    expect(heading('새 버전이 나왔어요')).toBeNull();
    back();
    expect(h.update.dismiss).not.toHaveBeenCalled();
    expect(heading('새 버전이 나왔어요')).not.toBeNull();
    back();
    expect(h.update.dismiss).toHaveBeenCalledTimes(1);
    expect(h.minimize).not.toHaveBeenCalled();
  });
});

describe('체류 선택과 지도', () => {
  const NOW = new Date(2026, 5, 10, 15, 0).getTime();
  const ago = (min: number) => toLocalIso(NOW - min * 60_000);
  const HERE = { lat: 37.5, lng: 127 };
  const CAFE = { lat: 37.2, lng: 127.2 };

  // 저장된 체류 1개와 지금 머무는 중인 장소 1개를 만든다
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    Element.prototype.scrollIntoView = vi.fn();
    await insertStay({ start_ts: ago(180), end_ts: ago(120), ...CAFE, label: null, source: 'import' });
    for (const min of [20, 10, 0]) {
      await insertPoint({ ts: ago(min), ...HERE, accuracy_m: 10, source: 'collector' });
    }
  });
  afterEach(async () => {
    for (const s of await getAllStays()) {
      await updateStayLabel(s.id, null);
      await deleteStay(s.id);
    }
    await deletePoints((await getAllPoints()).map((p) => p.id));
    vi.useRealTimers();
  });

  const cards = () => within(screen.getByRole('main')).getAllByRole('listitem');
  const picked = () => cards().map((c) => c.hasAttribute('data-selected'));
  async function openWithCards() {
    await openApp();
    await waitFor(() => expect(cards()).toHaveLength(2));
  }

  it('저장된 체류와 진행 중 체류는 하나만 선택되고, 지도가 그 위치로 간다', async () => {
    await openWithCards();
    expect(h.map!.focus).toBeNull();
    fireEvent.click(cards()[0]);
    expect(picked()).toEqual([true, false]);
    expect(h.map!.focus).toEqual(CAFE);
    fireEvent.click(cards()[1]);
    expect(picked()).toEqual([false, true]);
    expect(h.map!.focus).toEqual(HERE);
    fireEvent.click(cards()[0]);
    expect(picked()).toEqual([true, false]);
    fireEvent.click(cards()[0]);
    expect(picked()).toEqual([false, false]);
    fireEvent.click(cards()[1]);
    fireEvent.click(cards()[1]);
    expect(picked()).toEqual([false, false]);
    expect(h.map!.focus).toBeNull();
  });

  it.each([0, 1])('날짜를 옮기면 %i번 카드의 선택이 풀린다', async (i) => {
    await openWithCards();
    fireEvent.click(cards()[i]);
    tap('전날');
    expect(h.map!.focus).toBeNull();
    tap('다음날');
    await waitFor(() => expect(picked()).toEqual([false, false]));
  });

  it('지도의 마커를 누르면 그 체류가 선택된다', async () => {
    await openWithCards();
    fireEvent.click(cards()[1]);
    act(() => h.map!.onStayTap(h.map!.stays[0].id!));
    expect(picked()).toEqual([true, false]);
  });

  it('카드를 골라도 지도에 넘기는 궤적과 마커 배열은 새로 만들어지지 않는다', async () => {
    await openWithCards();
    const { trackPoints, stays } = h.map!;
    expect(trackPoints.length).toBeGreaterThan(0);
    expect(stays).toHaveLength(2);
    fireEvent.click(cards()[0]);
    expect(h.map!.trackPoints).toBe(trackPoints);
    expect(h.map!.stays).toBe(stays);
  });

  it('같은 이름의 체류는 대표 좌표에 마커를 찍는다', async () => {
    const [first] = await getAllStays().then((all) => all.filter((s) => !s.deleted));
    await updateStayLabel(first.id, '카페');
    await insertStay({
      start_ts: ago(100), end_ts: ago(60), lat: 37.2002, lng: 127.2, label: '카페', source: 'import',
    });
    await openApp();
    await waitFor(() => expect(cards()).toHaveLength(3));
    await waitFor(() => expect(h.map!.stays[0].lat).toBeCloseTo(37.2001, 6));
    expect(h.map!.stays[1].lat).toBe(h.map!.stays[0].lat);
  });

  it('체류를 지우면 선택이 풀린다', async () => {
    window.confirm = vi.fn(() => true);
    await openWithCards();
    fireEvent.click(cards()[0]);
    fireEvent.click(within(cards()[0]).getByRole('button', { name: '삭제' }));
    await waitFor(() => expect(cards()).toHaveLength(1));
    expect(h.map!.focus).toBeNull();
  });

  // 아래 '진행 중 체류를 수정' 테스트는 지금까지의 체류를 저장해 이후 테스트에 진행 중 카드가 안 생기므로 그보다 먼저 둔다
  describe('방문한 날 달력', () => {
    const calendar = (i: number) => within(cards()[i]).queryByRole('button', { name: '이전 달' });
    const summary = () => screen.queryByText(/^이달 (\d+일 방문|방문 없음)/)?.textContent;
    const nameCafe = async (label: string) => {
      const stay = (await getAllStays()).find((s) => !s.deleted)!;
      await updateStayLabel(stay.id, label);
      // 같은 달의 다른 날에도 간 적이 있다
      await insertStay({
        start_ts: '2026-06-03T09:00:00.000+09:00',
        end_ts: '2026-06-03T10:00:00.000+09:00',
        ...CAFE,
        label,
        source: 'import',
      });
    };

    it('이름 붙인 카드를 펼치면 버튼 아래에 나오고, 접으면 없어진다', async () => {
      await nameCafe('카페');
      await openWithCards();
      expect(calendar(0)).toBeNull();
      fireEvent.click(cards()[0]);
      await waitFor(() => expect(summary()).toBe('이달 2일 방문 · 최고 1일 연속'));
      const remove = within(cards()[0]).getByRole('button', { name: '삭제' });
      expect(remove.compareDocumentPosition(calendar(0)!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      expect(calendar(1)).toBeNull();

      fireEvent.click(cards()[0]);
      await waitFor(() => expect(cards()[0].textContent).not.toContain('2026-06'));
    });

    it('이름 없는 장소에는 나오지 않는다', async () => {
      await openWithCards();
      fireEvent.click(cards()[0]);
      expect(picked()).toEqual([true, false]);
      expect(calendar(0)).toBeNull();
      fireEvent.click(cards()[1]);
      expect(calendar(1)).toBeNull();
    });

    it('진행 중인 카드에도 이름이 있으면 나온다', async () => {
      await insertStay({
        start_ts: '2026-06-03T09:00:00.000+09:00',
        end_ts: '2026-06-03T10:00:00.000+09:00',
        ...HERE,
        label: '집',
        source: 'import',
      });
      await openWithCards();
      await waitFor(() => expect(screen.getByText('집(현재 위치)')).toBeTruthy());
      fireEvent.click(cards()[1]);
      expect(calendar(1)).not.toBeNull();
    });

    it('보고 있는 날짜가 든 달부터 보여준다', async () => {
      await insertStay({
        start_ts: '2026-05-31T09:00:00.000+09:00',
        end_ts: '2026-05-31T10:00:00.000+09:00',
        ...CAFE,
        label: '카페',
        source: 'import',
      });
      await openWithCards();
      for (let i = 0; i < 10; i++) tap('전날');
      await waitFor(() => expect(cards()[0].textContent).toContain('카페'));
      fireEvent.click(cards()[0]);
      expect(within(cards()[0]).getByText('2026-05')).toBeTruthy();
    });

    it('달을 넘기거나 옆으로 쓸어도 카드와 홈의 날짜는 그대로다', async () => {
      await nameCafe('카페');
      await openWithCards();
      fireEvent.click(cards()[0]);
      tap('이전 달');
      expect(within(cards()[0]).getByText('2026-05')).toBeTruthy();

      const day = within(cards()[0]).getByText('15');
      fireEvent.touchStart(day, { changedTouches: [{ clientX: 100, clientY: 0 }] });
      fireEvent.touchEnd(day, { changedTouches: [{ clientX: 200, clientY: 0 }] });
      expect(within(cards()[0]).getByText('2026-04')).toBeTruthy();
      expect(picked()).toEqual([true, false]);
      expect(button(/2026-06-10.*오늘/)).toBeTruthy();
    });

    it('달력의 날짜를 누르면 카드가 접힌다', async () => {
      await nameCafe('카페');
      await openWithCards();
      fireEvent.click(cards()[0]);
      fireEvent.click(within(cards()[0]).getByText('15'));
      expect(picked()).toEqual([false, false]);
    });

    it('이름을 바꾸면 새 이름의 방문한 날을 보여주고, 이름을 지우면 없어진다', async () => {
      await nameCafe('카페');
      await insertStay({
        start_ts: '2026-06-05T09:00:00.000+09:00',
        end_ts: '2026-06-05T10:00:00.000+09:00',
        ...CAFE,
        label: '빵집',
        source: 'import',
      });
      await openWithCards();
      fireEvent.click(cards()[0]);
      await waitFor(() => expect(summary()).toMatch(/^이달 2일/));
      const rename = (value: string) => {
        fireEvent.click(within(cards()[0]).getByRole('button', { name: '수정' }));
        fireEvent.change(screen.getByRole('textbox'), { target: { value } });
        tap(value ? '저장' : '이름 지우기');
      };

      rename('빵집');
      await waitFor(() => tap('합치기'));
      await waitFor(() => expect(summary()).toMatch(/^이달 3일/));
      await waitFor(() => expect(heading('장소 이름')).toBeNull());

      rename('');
      await waitFor(() => expect(calendar(0)).toBeNull());
    });

    it('기록이 바뀌어 홈을 새로 읽으면 펼친 달력도 함께 읽는다', async () => {
      await nameCafe('카페');
      await openWithCards();
      fireEvent.click(cards()[0]);
      await waitFor(() => expect(summary()).toMatch(/^이달 2일/));
      const old = (await getAllStays()).find((s) => !s.deleted && s.start_ts.startsWith('2026-06-03'))!;
      await deleteStay(old.id);
      await act(() => client.invalidateQueries({ queryKey: [TIMELINE] }));
      await waitFor(() => expect(summary()).toMatch(/^이달 1일/));
    });
  });

  it('진행 중 체류를 수정하면 저장한 뒤 이름 시트를 열고 선택을 푼다', async () => {
    await openWithCards();
    fireEvent.click(cards()[1]);
    fireEvent.click(within(cards()[1]).getByRole('button', { name: '수정' }));
    await waitFor(() => expect(heading('장소 이름')).not.toBeNull());
    expect(h.map!.focus).toBeNull();
    await waitFor(() => expect(picked()).toEqual([false, false]));
  });
});

describe('언어', () => {
  afterEach(() => act(() => setLanguageChoice('ko')));

  it('고르면 시트를 연 채로 화면 전체가 바뀌고, 다시 열어도 남는다', async () => {
    await openApp();
    openTab('설정');
    expect(button('Language').textContent).toBe('Language🇰🇷');
    tap('Language'); // 이름은 번역하지 않는다
    expect(button(/한국어.*\+82/).textContent).toContain('🇰🇷한국어+82');
    expect(button(/English.*\+1/).textContent).toContain('🇺🇸English+1');
    tap(/English.*\+1/);
    expect(heading('Language')).not.toBeNull();
    expect(button(/English.*\+1/).dataset.selected).toBe('true');
    tap('Close');
    expect(page()).toBe('Settings');
    expect(button('Language').textContent).toBe('Language🇺🇸');
    openTab('Stats');
    expect(page()).toBe('Stats');
    expect(store.get('language')).toBe('en');
  });

  it('영어 화면에 한국어가 남아 있지 않다', async () => {
    act(() => setLanguageChoice('en'));
    const { container } = await openApp();
    const korean = () => container.textContent!.match(/[가-힣]+/g);
    for (const name of ['Home', 'Search', 'Settings', 'Stats']) {
      openTab(name);
      expect([name, korean()]).toEqual([name, null]);
    }
    for (const unit of ['Day', 'Week', 'Month', 'Year']) {
      tap(unit);
      await act(async () => {});
      expect([unit, korean()]).toEqual([unit, null]);
    }
  });
});
