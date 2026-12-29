import type { Stay } from '../../db/stays';
import { continuesVisit } from '../stats/computeStats';

/**
 * 이름별 방문 횟수(많은 순). 통계와 같은 기준으로 센다(ADR-032).
 * 사이에 다른 곳에 들렀는지도 봐야 하므로 이름 없는 체류까지 모두 시간순으로 넘겨야 한다
 */
export function countVisits(stays: Stay[]): { label: string; visits: number }[] {
  const counts = new Map<string, number>();
  for (const [i, s] of stays.entries()) {
    if (s.label === null || continuesVisit(stays[i - 1], s)) continue;
    counts.set(s.label, (counts.get(s.label) ?? 0) + 1);
  }
  return [...counts]
    .map(([label, visits]) => ({ label, visits }))
    .sort((a, b) => b.visits - a.visits || a.label.localeCompare(b.label));
}
