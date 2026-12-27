import type { RefCallback } from 'react';
import { RedDot } from '../../components/RedDot';
import { fmtDuration, toDate } from '../../lib/date';

// 자정 넘김 체류는 양쪽 날짜 리스트에 다 떠서, 보는 날짜와 다른 날의 시각엔 날짜 표식을 붙인다
function fmtTime(ts: string, viewDate: string): string {
  const time = ts.slice(11, 16);
  const day = ts.slice(0, 10);
  if (day === viewDate) return time;
  const diff = Math.round((toDate(day).getTime() - toDate(viewDate).getTime()) / 86_400_000);
  if (diff === -1) return `${time}(어제)`;
  if (diff === 1) return `${time}(다음날)`;
  const [, m, d] = day.split('-');
  return `${time}(${Number(m)}/${Number(d)})`;
}

interface StayCardProps {
  title: string;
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
  return (
    <li
      ref={cardRef}
      onClick={onClick}
      data-selected={selected || undefined}
      className="glass-card glass-press relative rounded-[22px] px-4 py-3"
    >
      <div className="flex items-baseline justify-between">
        <span
          className={`flex items-center gap-[7px] font-semibold ${
            live ? 'text-blue-700 dark:text-blue-300' : 'text-slate-900 dark:text-slate-100'
          }`}
        >
          {title}
          {nameHint && !selected && <RedDot label="이름을 붙일 수 있음" />}
        </span>
        <span className="text-sm text-slate-600 dark:text-slate-300">
          {fmtDuration(Date.parse(endTs) - Date.parse(startTs))}
          {live ? '째' : ''}
        </span>
      </div>
      <div className="flex justify-between gap-2 text-sm text-slate-600 dark:text-slate-300">
        <span>
          {fmtTime(startTs, viewDate)} ~ {live ? '진행 중' : fmtTime(endTs, viewDate)}
        </span>
        {nameHint && !selected && (
          <span className="text-[13px] font-semibold text-blue-700 dark:text-blue-300">
            눌러서 이름 붙이기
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
              {lat.toFixed(5)}, {lng.toFixed(5)}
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
                수정
                {nameHint && selected && <RedDot label="이름을 붙일 수 있음" />}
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
                  삭제
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}
