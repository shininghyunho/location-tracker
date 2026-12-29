import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getStaysByRange } from '../../db/stays';
import {
  isCurrentPeriod,
  periodLabel,
  periodRange,
  shiftPeriod,
  startOfPeriod,
} from './period';
import type { PeriodUnit } from './period';
import { addDaysStr, todayStr } from '../../lib/date';
import { slideClass } from '../../lib/slide';
import type { SlideDir } from '../../lib/slide';
import { computeStats, UNLABELED } from './computeStats';
import { buildDayHistory } from './dayHistory';
import { DayStats } from './DayStats';
import { MonthStats } from './MonthStats';
import { Heatmap, PlaceList } from './PlaceList';
import { WeekStats } from './WeekStats';
import { YearStats } from './YearStats';
import type { FeatureHint } from '../hints/hints';
import { useSwipe } from '../../lib/useSwipe';
import { ChevronLeft, ChevronRight } from '../../components/icons';
import { RedDot } from '../../components/RedDot';
import { SelectionMarker } from '../../components/SelectionMarker';
import { t } from '../../i18n';

const UNITS: PeriodUnit[] = ['day', 'week', 'month', 'year'];

// 랭킹 상위 4곳은 고정 색, 나머지는 회색 '기타'(설계 §2)
const PLACE_COLORS = ['bg-blue-500', 'bg-emerald-500', 'bg-amber-500', 'bg-violet-500'];
const ETC_COLOR = 'bg-slate-400';

interface StatsPanelProps {
  hints: FeatureHint[];
  onSeen: (hint: FeatureHint) => void;
}

export function StatsPanel({ hints, onSeen }: StatsPanelProps) {
  const today = todayStr();
  const [unit, setUnit] = useState<PeriodUnit>('week');
  const [anchor, setAnchor] = useState(() => startOfPeriod('week', today));
  // 메인 화면과 동일하게 이동 방향의 slide-in을 한 번 재생 — 단위 버튼을 누르면 방향 없음(null)
  const [slideDir, setSlideDir] = useState<SlideDir>(null);

  // 보고 있는 통계의 빨간 점은 없앤다. 버튼과 스와이프 어느 쪽으로 열어도 같다
  useEffect(() => onSeen(`stats.${unit}`), [unit, onSeen]);
  const unseen = UNITS.filter((u) => u !== unit && hints.includes(`stats.${u}`));

  // 단위를 바꾸면 오늘이 든 기간으로 초기화 — 주↔월 앵커는 서로 호환되지 않는다
  const changeUnit = (u: PeriodUnit, dir: SlideDir = null) => {
    setUnit(u);
    setAnchor(startOfPeriod(u, today));
    setSlideDir(dir);
  };
  const moveBy = (delta: number) => {
    setSlideDir(delta > 0 ? 'next' : 'prev');
    setAnchor(shiftPeriod(unit, anchor, delta));
  };

  // 본문을 왼쪽으로 쓸면 일→주→월→연→일, 오른쪽으로 쓸면 반대로 돈다. 새 화면은 손가락이 움직인 쪽으로 들어온다
  const turnUnit = (delta: number, dir: SlideDir) =>
    changeUnit(UNITS[(UNITS.indexOf(unit) + delta + UNITS.length) % UNITS.length], dir);
  const swipeUnit = useSwipe(
    () => turnUnit(1, 'next'),
    () => turnUnit(-1, 'prev'),
  );
  // 날짜 위에서만 기간을 넘긴다. 왼쪽 스와이프 = 다음 기간(미래는 ▶ 버튼과 동일하게 차단), 오른쪽 스와이프 = 이전 기간
  const swipePeriod = useSwipe(
    () => {
      if (!isCurrentPeriod(unit, anchor, today)) moveBy(1);
    },
    () => moveBy(-1),
  );

  const { fromDate, toDate } = periodRange(unit, anchor);
  const { data: yearStays } = useQuery({
    queryKey: ['stats', fromDate, toDate],
    queryFn: () => getStaysByRange(fromDate, toDate),
    enabled: unit === 'year',
  });
  // 일·주·월 통계는 평소·처음 간 곳처럼 과거 전체가 필요하다. 기간을 넘겨도 다시 읽지 않게 여기서 한 번만 읽는다
  const historyToDate = addDaysStr(today, 1);
  const { data: allStays } = useQuery({
    queryKey: ['stats', '', historyToDate],
    queryFn: () => getStaysByRange('', historyToDate),
    enabled: unit !== 'year',
  });
  const history = useMemo(() => (allStays ? buildDayHistory(allStays) : null), [allStays]);
  const stats = useMemo(
    () =>
      computeStats(
        (allStays ?? []).filter((s) => s.end_ts.slice(0, 10) >= fromDate && s.start_ts.slice(0, 10) < toDate),
        fromDate,
        toDate,
      ),
    [allStays, fromDate, toDate],
  );

  // 색은 라벨된 장소에만 — 이름 없는 장소(합산 묶음)는 회색·'기타' 취급.
  // 주는 시간표와 색을 같이 쓰므로 시간표에서 넓게 보이는, 오래 머문 곳부터 색을 준다
  const labeled = stats.places.filter((p) => p.key !== UNLABELED);
  if (unit === 'week') labeled.sort((a, b) => b.durationMs - a.durationMs);
  const colorOf = (key: string) => {
    if (key === UNLABELED) return ETC_COLOR;
    const idx = labeled.findIndex((p) => p.key === key);
    return idx >= 0 && idx < PLACE_COLORS.length ? PLACE_COLORS[idx] : ETC_COLOR;
  };

  const placeList = (
    <PlaceList
      places={stats.places}
      barBy="visitCount"
      colorOf={colorOf}
      detail={(p) => <Heatmap grid={stats.heatmap[p.key]} />}
      calendarDate={unit === 'month' ? anchor : undefined}
      empty={t.common.noStaysInPeriod}
    />
  );

  return (
    <div className="absolute inset-0 flex flex-col px-4 pt-10 short:pt-2 wide:pt-4">
      <h1 className="pb-3 text-xl font-bold leading-[44px] text-slate-900 dark:text-slate-100">{t.stats.title}</h1>

      <div className="flex flex-wrap items-center justify-between rounded-[26px] p-1 glass">
        <div className="relative flex gap-0.5">
          <SelectionMarker className="rounded-full bg-blue-600" />
          {UNITS.map((u) => (
            <button
              key={u}
              type="button"
              data-selected={unit === u || undefined}
              aria-label={unseen.includes(u) ? t.stats.unseen(t.stats.units[u]) : undefined}
              onClick={() => changeUnit(u)}
              className={`relative rounded-full px-2 py-2 text-sm font-semibold transition-colors duration-200 motion-reduce:transition-none ${
                unit === u ? 'text-white' : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {t.stats.units[u]}
              {unseen.includes(u) && <RedDot className="absolute -right-0.5 top-[3px]" />}
            </button>
          ))}
        </div>
        <div {...swipePeriod} className="flex items-center">
          <button
            type="button"
            onClick={() => moveBy(-1)}
            aria-label={t.stats.prevPeriod}
            className="px-1 py-2.5 text-slate-900 dark:text-slate-100"
          >
            <ChevronLeft />
          </button>
          <span className="whitespace-nowrap text-[13px] font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {periodLabel(unit, anchor)}
          </span>
          <button
            type="button"
            onClick={() => moveBy(1)}
            disabled={isCurrentPeriod(unit, anchor, today)}
            aria-label={t.stats.nextPeriod}
            className="px-1 py-2.5 text-slate-900 disabled:opacity-35 dark:text-slate-100"
          >
            <ChevronRight />
          </button>
        </div>
      </div>

      {unseen.length > 0 && (
        <p className="px-1 pt-2.5 text-[13px] leading-[18px] text-slate-900 dark:text-slate-100">
          {t.stats.unseenNote(unseen.map((u) => t.stats.units[u]))}
        </p>
      )}

      <div {...swipeUnit} className="mt-3 flex grow flex-col overflow-x-hidden overflow-y-auto overscroll-contain pb-3">
        {/* key로 remount → 기간이 바뀔 때마다 이동 방향의 slide-in이 한 번 재생된다 */}
        <div key={`${unit}-${anchor}`} className={`stats-cards flex flex-col gap-3 wide:flow-root ${slideClass(slideDir)}`}>
          {unit === 'day' ? (
            history && <DayStats history={history} date={anchor} today={today} />
          ) : unit === 'year' ? (
            <YearStats stays={yearStays} year={Number(anchor.slice(0, 4))} today={today} />
          ) : !history ? null : (
            // 주·월은 이력까지 읽은 뒤 한 번에 그린다 — 위쪽 카드가 나중에 끼어들며 화면이 밀리지 않게
            unit === 'month' ? (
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
            )
          )}
        </div>
      </div>
    </div>
  );
}
