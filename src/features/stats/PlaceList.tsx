import { useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronDown } from '../../components/icons';
import { fmtDuration, weekdaysFromMon } from '../../lib/date';
import { placeName, UNLABELED } from './computeStats';
import type { PlaceStat } from './computeStats';
import { PlaceCalendar } from './PlaceCalendar';
import { finishTapHint, shouldShowTapHint } from './placeTapHint';
import { Card, SUB } from './StatsCard';
import { TapHint } from './TapHint';
import { t } from '../../i18n';

// 요일별 시간대 표 — 주·월·연에서 장소를 펼치면 나온다
export function Heatmap({ grid }: { grid: number[][] }) {
  const weekdays = weekdaysFromMon();
  const maxCell = Math.max(1, ...grid.flat());
  return (
    <div className="mt-2 flex flex-col gap-0.5">
      {grid.map((row, w) => (
        <div key={weekdays[w]} className="flex items-center gap-0.5">
          <span className="w-6 text-[10px] rtl:w-12 text-slate-600 dark:text-slate-400">{weekdays[w]}</span>
          {row.map((ms, h) => (
            <div
              key={h}
              className="h-3 flex-1 rounded-[2px] bg-blue-600"
              style={{ opacity: ms === 0 ? 0.08 : 0.2 + 0.8 * (ms / maxCell) }}
            />
          ))}
        </div>
      ))}
      <div className="flex justify-between ps-6 rtl:ps-12 text-[10px] text-slate-600 dark:text-slate-400">
        {[0, 6, 12, 18, 24].map((h) => (
          <span key={h}>{t.date.clockHour(h)}</span>
        ))}
      </div>
    </div>
  );
}

interface PlaceListProps<P extends PlaceStat> {
  places: P[]; // 보여줄 순서대로
  barBy: 'durationMs' | 'visitCount'; // 막대 길이와 순서의 기준
  colorOf: (key: string) => string;
  detail: (place: P) => ReactNode; // 펼쳤을 때 달력 아래에 나오는 시간대 그림
  calendarDate?: (key: string) => string; // 달력이 처음 보여줄 달에 든 날짜, 없으면 오늘
  ranked?: boolean;
  empty: string;
  note?: ReactNode;
}

// 일·주·월·연이 함께 쓰는 '머문 곳' 카드. 줄을 누르면 방문한 날과 시간대가 펼쳐진다
export function PlaceList<P extends PlaceStat>({
  places,
  barBy,
  colorOf,
  detail,
  calendarDate,
  ranked,
  empty,
  note,
}: PlaceListProps<P>) {
  const [open, setOpen] = useState<string | null>(null);
  // 줄을 한 번이라도 누르면 눌리는 것을 안 것이므로 다시 안내하지 않는다
  const [hint, setHint] = useState(shouldShowTapHint);
  const toggle = (key: string) => {
    setOpen(open === key ? null : key);
    if (!hint) return;
    finishTapHint();
    setHint(false);
  };
  const max = Math.max(1, ...places.map((p) => p[barBy]));
  return (
    <Card
      title={t.stats.placesTitle}
      desc={barBy === 'durationMs' ? t.stats.byDuration : t.stats.byVisits}
    >
      {places.length === 0 && <p className={SUB}>{empty}</p>}
      <ul className="flex flex-col gap-0.5">
        {places.map((p, i) => {
          const unlabeled = p.key === UNLABELED;
          return (
            <li key={p.key}>
              <button
                type="button"
                aria-expanded={open === p.key}
                onClick={() => toggle(p.key)}
                className="block w-full rounded-lg py-1 text-start active:bg-slate-900/[0.07] dark:active:bg-white/10"
              >
                <span className="flex items-center gap-1.5">
                  <span
                    className={`min-w-0 grow truncate font-semibold ${unlabeled ? 'text-slate-600 dark:text-slate-300' : ''}`}
                  >
                    {ranked && `${i + 1}. `}
                    <bdi>{placeName(p.key)}</bdi>
                  </span>
                  <span className="shrink-0 whitespace-nowrap tabular-nums text-slate-600 dark:text-slate-300">
                    {fmtDuration(p.durationMs)} · {t.stats.visits(p.visitCount)}
                  </span>
                  <span
                    className={`shrink-0 transition-transform motion-reduce:transition-none ${
                      open === p.key ? 'rotate-180' : ''
                    }`}
                  >
                    <ChevronDown />
                  </span>
                </span>
                <span className="mt-1 block h-2 rounded-e bg-slate-900/[0.07] dark:bg-white/10">
                  <span
                    className={`block h-2 rounded-e ${colorOf(p.key)}`}
                    style={{ width: `${(p[barBy] / max) * 100}%` }}
                  />
                </span>
                {hint && i === 0 && <TapHint />}
              </button>
              {open === p.key && (
                // 달력이나 시간대를 눌러도 접힌다. 달을 넘기는 버튼만 접히지 않게 한다
                <div
                  className="press-free"
                  onClick={(e) => {
                    if (!(e.target as Element).closest('button')) toggle(p.key);
                  }}
                >
                  {!unlabeled && <PlaceCalendar label={p.key} date={calendarDate?.(p.key)} />}
                  <div className="pt-1">{detail(p)}</div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {note}
    </Card>
  );
}
