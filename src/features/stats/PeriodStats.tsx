import { useMemo } from 'react';
import { splitByDay } from '../../lib/localTime';
import { computeStats, UNLABELED } from './computeStats';
import type { DayHistory } from './dayHistory';
import { MonthStats } from './MonthStats';
import { isCurrentPeriod, periodRange } from './period';
import { Heatmap, PlaceList } from './PlaceList';
import { WeekStats } from './WeekStats';
import { t } from '../../i18n';

// 랭킹 상위 4곳은 고정 색, 나머지는 회색 '기타'(설계 §2)
const PLACE_COLORS = ['bg-blue-500', 'bg-emerald-500', 'bg-amber-500', 'bg-violet-500'];
const ETC_COLOR = 'bg-slate-400';

interface PeriodStatsProps {
  history: DayHistory;
  unit: 'week' | 'month';
  anchor: string; // 그 주 월요일 또는 그 달 1일
  today: string;
}

// 주·월 통계가 함께 쓰는 머문 곳 카드와 장소 색을 만든다. 일·연 통계는 각자 계산한다
export function PeriodStats({ history, unit, anchor, today }: PeriodStatsProps) {
  const stats = useMemo(() => {
    const { fromDate, toDate } = periodRange(unit, anchor);
    return computeStats(
      history.stays.filter((s) => s.end_ts.slice(0, 10) >= fromDate && s.start_ts.slice(0, 10) < toDate),
      fromDate,
      toDate,
    );
  }, [history, unit, anchor]);

  // 색은 라벨된 장소에만 — 이름 없는 장소(합산 묶음)는 회색·'기타' 취급.
  // 주는 시간표와 색을 같이 쓰므로 시간표에서 넓게 보이는, 오래 머문 곳부터 색을 준다
  const labeled = stats.places.filter((p) => p.key !== UNLABELED);
  if (unit === 'week') labeled.sort((a, b) => b.durationMs - a.durationMs);
  const colorOf = (key: string) =>
    PLACE_COLORS[labeled.findIndex((p) => p.key === key)] ?? ETC_COLOR;

  // 주는 두 달에 걸칠 수 있어, 달력은 그 장소를 기간 안에서 마지막으로 방문한 달을 보여준다
  const lastVisitDate = (key: string) => {
    const { toDate } = periodRange(unit, anchor);
    const last = history.stays.findLast((s) => s.label === key && s.start_ts.slice(0, 10) < toDate)!;
    return splitByDay(last.start_ts, last.end_ts).findLast((piece) => piece.date < toDate)!.date;
  };

  const placeList = (
    <PlaceList
      places={stats.places}
      barBy="visitCount"
      colorOf={colorOf}
      detail={(p) => <Heatmap grid={stats.heatmap[p.key]} />}
      calendarDate={lastVisitDate}
      empty={isCurrentPeriod(unit, anchor, today) ? t.common.noStaysYet : t.common.noStaysInPeriod}
    />
  );

  return unit === 'month' ? (
    <MonthStats history={history} month={anchor} today={today} places={placeList} />
  ) : (
    <WeekStats
      history={history}
      week={anchor}
      today={today}
      places={placeList}
      topPlaces={labeled.slice(0, PLACE_COLORS.length).map((p) => p.key)}
      colorOf={colorOf}
      etcColor={ETC_COLOR}
    />
  );
}
