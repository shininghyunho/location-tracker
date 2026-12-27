import { useCallback, useEffect, useState } from 'react';
import { appLog } from '../../lib/appLog';
import { dismissImportHint, isImportHintSaved, resolveImportHint } from '../import/importHint';
import type { PeriodUnit } from '../stats/period';

// 2단계에서 빨간 점으로 알려 주는 기능. 통계는 일·주·월·연을 따로 센다
export type FeatureHint = `stats.${PeriodUnit}` | 'theme' | 'about' | 'unnamed';

const KEY = 'featureHints';
const ALL: FeatureHint[] = [
  'stats.day',
  'stats.week',
  'stats.month',
  'stats.year',
  'theme',
  'about',
  'unnamed',
];

// 아직 써 보지 않은 기능 목록. 저장값이 없으면 2단계를 시작하지 않은 것이라 아무것도 표시하지 않는다
export function readFeatureHints(): FeatureHint[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(saved) ? ALL.filter((h) => saved.includes(h)) : [];
  } catch {
    return [];
  }
}

export function finishFeatureHint(hint: FeatureHint): FeatureHint[] {
  const before = readFeatureHints();
  if (!before.includes(hint)) return before;
  const rest = before.filter((h) => h !== hint);
  localStorage.setItem(KEY, JSON.stringify(rest));
  return rest;
}

// 가져오기 안내를 열면 1단계를 끝낸다. 1단계 점이 있던 사용자만 2단계로 넘어가므로 기존 사용자에게는 점이 생기지 않는다
export function finishImportHint(): FeatureHint[] {
  const wasShown = isImportHintSaved();
  dismissImportHint();
  if (wasShown) localStorage.setItem(KEY, JSON.stringify(ALL));
  return readFeatureHints();
}

export interface Hints {
  importGuide: boolean; // 1단계
  features: FeatureHint[]; // 2단계
}

export function useHints() {
  const [importGuide, setImportGuide] = useState(false);
  const [features, setFeatures] = useState(readFeatureHints);
  useEffect(() => {
    resolveImportHint()
      .then(setImportGuide)
      .catch((err) => appLog('error', 'importHint', String(err)));
  }, []);
  const finishImport = useCallback(() => {
    setFeatures(finishImportHint());
    setImportGuide(false);
  }, []);
  const finishFeature = useCallback((hint: FeatureHint) => setFeatures(finishFeatureHint(hint)), []);
  const hints: Hints = { importGuide, features };
  return { hints, finishImport, finishFeature };
}
