import { beforeEach, expect, test, vi } from 'vitest';
import { readJson, readText, removeStored, writeJson, writeText } from './storage';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
});

test('저장값이 없으면 null을 돌려준다', () => {
  expect(readText('themeMode')).toBeNull();
  expect(readJson('searchHistory')).toBeNull();
});

test('문자열과 JSON을 저장한 그대로 읽는다', () => {
  writeText('themeMode', 'dark');
  writeJson('searchHistory', ['집', '회사']);
  expect(store.get('themeMode')).toBe('dark');
  expect(readText('themeMode')).toBe('dark');
  expect(readJson('searchHistory')).toEqual(['집', '회사']);
});

test('JSON으로 해석할 수 없는 값은 null로 읽는다', () => {
  writeText('update.dismissed', '0.7.0@2026-12-27');
  expect(readJson('update.dismissed')).toBeNull();
});

test('지운 키는 null로 읽힌다', () => {
  writeText('storage.limitBytes', '1');
  removeStored('storage.limitBytes');
  expect(readText('storage.limitBytes')).toBeNull();
});
