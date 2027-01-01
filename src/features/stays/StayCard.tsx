import { useEffect, useState } from 'react';
import type { RefCallback } from 'react';
import { RedDot } from '../../components/RedDot';
import { daysBetween, fmtDuration } from '../../lib/date';
import { PlaceCalendar } from '../stats/PlaceCalendar';
import { t } from '../../i18n';

// 자정 넘김 체류는 양쪽 날짜 리스트에 다 떠서, 보는 날짜와 다른 날의 시각엔 날짜 표식을 붙인다
function fmtTime(ts: string, viewDate: string): string {
  const time = ts.slice(11, 16);
  const day = ts.slice(0, 10);
  if (day === viewDate) return time;
  const diff = daysBetween(viewDate, day);
  if (diff === -1) return t.date.onYesterday(time);
  if (diff === 1) return t.date.onNextDay(time);
  const [, m, d] = day.split('-');
  return t.date.onDay(time, Number(m), Number(d));
}

// 카드가 접히는 시간(index.css의 --selection-move, 380ms)보다 조금 길게 잡는다
const FOLD_MS = 400;

// 펼친 카드에만 달력을 둔다. 접을 때 바로 없애면 카드 높이가 갑자기 줄어들어, 다 접힌 뒤에 없앤다
function useShownUntilFolded(selected: boolean): boolean {
  const [shown, setShown] = useState(selected);
  if (selected && !shown) setShown(true);
  useEffect(() => {
    if (selected) return;
    const timer = setTimeout(() => setShown(false), FOLD_MS);
    return () => clearTimeout(timer);
  }, [selected]);
  return selected || shown;
}

interface StayCardProps {
  title: string;
  placeLabel: string | null; // 방문한 날을 찾을 장소 이름. 없으면 달력을 보여주지 않는다
  live: boolean; // 진행 중 표시 — 파란 강조, 시간 '째' 접미사, 종료시각 대신 '진행 중'
  nameHint?: boolean; // 이름을 붙이도록 빨간 점으로 안내. 펼치면 점이 '수정' 버튼으로 옮겨 간다
  viewDate: string;
  startTs: string;
  endTs: string;
  lat: number;
  lng: number;
  selected: boolean;
  onClick: () => void;
  onEdit: () => void;
  onDelete?: () => void;
  cardRef?: RefCallback<HTMLLIElement>;
}

export function StayCard({
  title,
  placeLabel,
  live,
  nameHint = false,
  viewDate,
  startTs,
  endTs,
  lat,
  lng,
  selected,
  onClick,
  onEdit,
  onDelete,
  cardRef,
}: StayCardProps) {
  const duration = fmtDuration(Date.parse(endTs) - Date.parse(startTs));
  const showCalendar = useShownUntilFolded(selected);
  return (
    <li
      ref={cardRef}
      onClick={onClick}
      data-selected={selected || undefined}
      className="glass-card glass-press relative rounded-[22px] px-4 py-3"
    >
      <div className="flex items-baseline justify-between gap-2">
        <span
          title={title}
          className={`flex min-w-0 items-center gap-[7px] font-semibold ${
            live ? 'text-blue-700 dark:text-blue-300' : 'text-slate-900 dark:text-slate-100'
          }`}
        >
          <bdi className="truncate">{title}</bdi>
          {nameHint && !selected && <RedDot label={t.stay.canName} />}
        </span>
        <span className="shrink-0 whitespace-nowrap text-sm text-slate-600 dark:text-slate-300">
          {live ? t.stay.lasting(duration) : duration}
        </span>
      </div>
      <div className="flex justify-between gap-2 text-sm text-slate-600 dark:text-slate-300">
        <span>
          {fmtTime(startTs, viewDate)} ~ {live ? t.stay.ongoing : fmtTime(endTs, viewDate)}
        </span>
        {nameHint && !selected && (
          <span className="text-[13px] font-semibold text-blue-700 dark:text-blue-300">
            {t.stay.tapToName}
          </span>
        )}
      </div>
      {/* 좌표는 매일 보는 정보가 아니라서 펼쳤을 때만 (U19) */}
      <div className="selection-fold" data-open={selected || undefined}>
        {/* visibility는 접힐 때만 서서히 바꾼다 — 펼친 채로 탭을 옮기면 홈 화면과 함께 바로 숨어야 한다 */}
        <div
          className={`min-h-0 overflow-hidden duration-[160ms] motion-reduce:transition-none ${
            selected ? 'transition-opacity' : 'invisible opacity-0 transition-[opacity,visibility]'
          }`}
        >
          <div>
            <div className="pt-1 text-xs text-slate-600 dark:text-slate-300">
              <bdi dir="ltr">
                {lat.toFixed(5)}, {lng.toFixed(5)}
              </bdi>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit();
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-white/70 py-2 text-sm font-semibold text-blue-700 dark:bg-white/15 dark:text-blue-300"
              >
                {t.stay.edit}
                {nameHint && selected && <RedDot label={t.stay.canName} />}
              </button>
              {onDelete && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete();
                  }}
                  className="flex-1 rounded-full bg-white/70 py-2 text-sm font-semibold text-red-700 dark:bg-white/15 dark:text-red-300"
                >
                  {t.stay.delete}
                </button>
              )}
            </div>
            {/* 달력을 누르면 카드의 다른 곳처럼 접힌다. 달을 넘기는 버튼만 접히지 않게 한다 */}
            {showCalendar && placeLabel && (
              <div
                onClick={(e) => {
                  if ((e.target as Element).closest('button')) e.stopPropagation();
                }}
              >
                <PlaceCalendar label={placeLabel} date={viewDate} />
              </div>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
