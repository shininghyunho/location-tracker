import '../../db/testDb';
import { beforeEach, expect, it, vi } from 'vitest';
import { dismissImportHint, resolveImportHint } from './importHint';
import { insertPoint } from '../../db/points';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  });
});

it('첫 설치면 기록이 쌓여도 안내를 열 때까지 표시하고, 기존 사용자에게는 표시하지 않는다', async () => {
  expect(await resolveImportHint()).toBe(true);

  await insertPoint({
    ts: '2026-07-01T09:00:00.000+09:00',
    lat: 37,
    lng: 127,
    accuracy_m: 10,
    source: 'collector',
  });
  expect(await resolveImportHint()).toBe(true);

  dismissImportHint();
  expect(await resolveImportHint()).toBe(false);

  // 저장값 없이 기록만 있는 상태 = 이전 버전에서 업데이트한 사용자
  store.clear();
  expect(await resolveImportHint()).toBe(false);
});
