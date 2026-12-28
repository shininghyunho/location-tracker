import { readJson, writeJson } from '../../lib/storage';

// 검색 기록 — 기기 로컬 성격이라 DB 대신 localStorage(최근 순, 최대 10개)
const KEY = 'searchHistory';
const MAX = 10;

export function getSearchHistory(): string[] {
  const raw = readJson(KEY);
  return Array.isArray(raw) ? raw.filter((v): v is string => typeof v === 'string') : [];
}

export function pushSearchHistory(label: string): string[] {
  const next = [label, ...getSearchHistory().filter((l) => l !== label)].slice(0, MAX);
  writeJson(KEY, next);
  return next;
}

export function removeSearchHistory(label: string): string[] {
  const next = getSearchHistory().filter((l) => l !== label);
  writeJson(KEY, next);
  return next;
}
