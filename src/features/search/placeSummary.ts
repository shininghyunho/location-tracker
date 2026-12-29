import type { Stay } from '../../db/stays';
import { DAY_MS, toDate } from '../../lib/date';
import { compareTs } from '../../lib/localTime';

export interface PlaceSummary {
  visitCount: number;
  totalMs: number;
  // 마지막 방문 종료일 기준 며칠 전인지 — 방문 이력이 없으면 null
  lastVisitDaysAgo: number | null;
}

export function computePlaceSummary(stays: Stay[], today: string): PlaceSummary {
  const totalMs = stays.reduce(
    (sum, s) => sum + (Date.parse(s.end_ts) - Date.parse(s.start_ts)),
    0,
  );
  const lastEnd = stays.reduce<string | null>(
    (max, s) => (max === null || compareTs(s.end_ts, max) > 0 ? s.end_ts : max),
    null,
  );
  return {
    visitCount: stays.length,
    totalMs,
    lastVisitDaysAgo:
      lastEnd === null
        ? null
        : Math.max(
            0,
            Math.round((toDate(today).getTime() - toDate(lastEnd.slice(0, 10)).getTime()) / DAY_MS),
          ),
  };
}
