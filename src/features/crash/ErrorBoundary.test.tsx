// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App } from '@capacitor/app';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { parseReport } from '../../../server/src/report';
import { recordError } from '../../lib/errorLog';
import { ErrorBoundary } from './ErrorBoundary';

vi.mock('@capacitor/app', () => ({ App: { getInfo: vi.fn(async () => ({ version: '1.0.0' })) } }));
vi.mock('@capacitor/device', () => ({
  Device: {
    getInfo: async () => ({ manufacturer: 'samsung', model: 'SM-S921N', platform: 'android', osVersion: '16' }),
  },
}));
const { post } = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => false },
  CapacitorHttp: { post },
}));
const respond = (status: number) => post.mockResolvedValueOnce({ status });

function Broken({ message }: { message: string }): never {
  throw new Error(message);
}
const crash = (message = 'boom') =>
  render(
    <ErrorBoundary>
      <Broken message={message} />
    </ErrorBoundary>,
  );
const findButton = (name: string) => screen.findByRole<HTMLButtonElement>('button', { name });
// 보낼 내용을 다 모으면 버튼을 누를 수 있다
async function tapWhenReady(name: string) {
  const button = await findButton(name);
  await vi.waitFor(() => expect(button.disabled).toBe(false));
  fireEvent.click(button);
}

beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  });
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  // React 개발 모드는 잡은 오류도 window로 다시 알려 jsdom이 출력한다
  window.addEventListener('error', (e) => e.preventDefault(), { once: true });
  post.mockReset();
});
afterEach(cleanup);

it('오류가 없으면 원래 화면을 보여준다', () => {
  render(<ErrorBoundary>정상 화면</ErrorBoundary>);
  expect(screen.getByText('정상 화면')).toBeTruthy();
});

it('보낼 내용에 보여 준 것을, 보내기를 누른 뒤에만 그대로 보낸다', async () => {
  crash("저장 실패 37.566535, 126.977969 '우리집'");
  expect(screen.getByRole('heading').textContent).toBe('화면을 표시하지 못했어요');

  await tapWhenReady('보낼 내용 보기');
  const shown = [...document.querySelectorAll('dd')].map((dd) => dd.textContent);
  expect(shown).toEqual([
    '화면이 이상해요',
    '(적지 않음)',
    '1.0.0',
    'samsung SM-S921N, 안드로이드 16',
    '[render] Error: 저장 실패 #, # …',
  ]);
  fireEvent.click(await findButton('닫기'));
  expect(post).not.toHaveBeenCalled();

  recordError('error', 'late', '화면을 본 뒤에 난 오류');
  respond(201);
  await tapWhenReady('오류 보내기');
  await screen.findByText('오류를 보냈어요');
  const { data } = post.mock.calls[0][0];
  expect(data).toEqual({ category: 'screen', message: '', appVersion: shown[2], device: shown[3], errors: [shown[4]] });
  expect(parseReport(data)).toEqual(data);
  expect(await findButton('다시 시작')).toBeTruthy();
});

it.each([
  [429, /1분 뒤에 다시 보내/],
  [502, /서버에 문제가 있어요/],
  ['offline', /인터넷 연결/],
])('전송 실패(%s)의 이유를 알리고 다시 보낼 수 있다', async (failure, text) => {
  crash();
  if (typeof failure === 'number') respond(failure);
  else post.mockRejectedValueOnce(new Error(failure));
  await tapWhenReady('오류 보내기');
  expect((await screen.findByRole('alert')).textContent).toMatch(text);

  respond(201);
  await tapWhenReady('다시 보내기');
  await screen.findByText('오류를 보냈어요');
});

it('보내는 동안 다시 누를 수 없다', async () => {
  crash();
  post.mockReturnValueOnce(new Promise(() => {}));
  await tapWhenReady('오류 보내기');
  expect((await findButton('보내는 중…')).disabled).toBe(true);
});

it('이미 보낸 오류면 보내기 버튼을 없애고, 다른 오류나 새 버전이면 다시 보낼 수 있다', async () => {
  crash();
  respond(201);
  await tapWhenReady('오류 보내기');
  await screen.findByText('오류를 보냈어요');
  cleanup();

  crash();
  await screen.findByText(/이미 보낸 오류예요/);
  expect(screen.queryByRole('button', { name: '오류 보내기' })).toBeNull();
  expect(await findButton('다시 시작')).toBeTruthy();
  cleanup();

  crash('다른 오류');
  await tapWhenReady('오류 보내기');
  cleanup();

  vi.mocked(App.getInfo).mockResolvedValueOnce({ version: '1.0.1', build: '2', id: '', name: '' });
  crash();
  await tapWhenReady('오류 보내기');
  expect(post).toHaveBeenCalledTimes(3);
});

it('보내지 못한 오류는 보낸 것으로 치지 않는다', async () => {
  crash();
  respond(502);
  await tapWhenReady('오류 보내기');
  await screen.findByRole('alert');
  cleanup();

  crash();
  await tapWhenReady('오류 보내기');
  expect(post).toHaveBeenCalledTimes(2);
});
