import { t } from '../../i18n';
import type { TextPart } from '../../i18n/richText';
import { fmtMonthDay, fmtMonthName } from '../../lib/date';
import type { YearStatsResult } from './computeYearStats';

const BUSY_MONTH_RATIO = 2; // 나머지 달 평균의 몇 배 이상이어야 문장으로 알릴지
const MIN_CHANGE_PCT = 10; // 작년과 이보다 적게 다르면 '비슷'으로 본다

export function changePct({ prev, cur }: { prev: number; cur: number }): number | null {
  return prev > 0 ? Math.round((cur / prev - 1) * 100) : null;
}

export function yearSummary(stats: YearStatsResult): TextPart[][] {
  const lines: TextPart[][] = [];
  const { halfTop, gone, monthlyM, compare } = stats;
  const movedTop = halfTop && halfTop.first !== halfTop.second ? halfTop : null;

  if (movedTop) lines.push(t.year.topMoved(movedTop.first, movedTop.second));

  // 바로 위 문장에서 말한 장소를 되풀이하지 않는다
  const left = gone.find((g) => g.key !== movedTop?.first);
  if (left) lines.push(t.year.goneLine(left.key, left.visitCount, fmtMonthDay(left.lastDate)));

  const active = monthlyM.filter((m) => m > 0);
  const maxM = Math.max(...monthlyM);
  if (active.length >= 3) {
    const othersAvg = (active.reduce((a, b) => a + b, 0) - maxM) / (active.length - 1);
    const ratio = maxM / othersAvg;
    if (ratio >= BUSY_MONTH_RATIO) {
      lines.push(t.year.busiest(fmtMonthName(monthlyM.indexOf(maxM)), t.stats.kmInt(maxM), ratio));
    }
  }

  if (compare) {
    const trips = changePct(compare.movesPerDay);
    const distance = changePct(compare.distancePerDayM);
    if (trips !== null && distance !== null) {
      const bigOnly = (pct: number) => (Math.abs(pct) >= MIN_CHANGE_PCT ? pct : null);
      if (bigOnly(trips) !== null || bigOnly(distance) !== null) {
        lines.push(t.year.changed(bigOnly(trips), bigOnly(distance)));
      }
    }
  }
  return lines;
}
