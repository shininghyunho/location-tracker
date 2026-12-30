// @vitest-environment jsdom
import { beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { getErrorLog } from './errorLog';
import { logUncaughtErrors } from './uncaughtErrors';

function rejectionEvent(reason: unknown) {
  return Object.assign(new Event('unhandledrejection'), { reason });
}

const store = new Map<string, string>();

beforeAll(() => logUncaughtErrors());

beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  });
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

it('처리되지 않은 오류를 남긴다', () => {
  window.dispatchEvent(new ErrorEvent('error', { message: 'Uncaught TypeError: x is not a function' }));
  expect(getErrorLog()).toEqual([
    { level: 'error', tag: 'uncaught', message: 'Uncaught TypeError: x is not a function', count: 1 },
  ]);
});

it('처리되지 않은 Promise 실패를 남긴다', () => {
  window.dispatchEvent(rejectionEvent(new Error('db closed')));
  expect(getErrorLog()).toEqual([{ level: 'error', tag: 'uncaught', message: 'Error: db closed', count: 1 }]);
});

it('이유 없이 실패한 Promise도 남긴다', () => {
  window.dispatchEvent(rejectionEvent(undefined));
  expect(getErrorLog()[0].message).toBe('undefined');
});

it('좌표와 장소 이름은 지우고 남긴다', () => {
  window.dispatchEvent(rejectionEvent(new Error("저장 실패 37.566535, 126.977969 '우리집'")));
  expect(getErrorLog()[0].message).toBe('Error: 저장 실패 #, # …');
});
