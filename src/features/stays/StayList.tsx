import type { MutableRefObject } from 'react';
import type { Stay } from '../../db/stays';
import { SelectionMarker } from '../../components/SelectionMarker';
import { slideClass } from '../../lib/slide';
import type { SlideDir } from '../../lib/slide';
import type { StayDraft } from './detectStays';
import { StayCard } from './StayCard';
import type { Selection } from './selection';
import { t } from '../../i18n';

interface StayListProps {
  viewDate: string;
  loading: boolean; // 아직 읽는 중이면 '기록 없음'을 띄우지 않는다
  stays: Stay[];
  liveStayId: number | null;
  ongoing: StayDraft | null;
  ongoingLabel: string | null;
  selected: Selection;
  slideDir: SlideDir;
  cardRefs: MutableRefObject<Map<number, HTMLLIElement>>;
  unnamedHint: boolean; // 이름 없는 장소에 빨간 점을 띄울지
  onSelect: (s: Selection) => void;
  onEdit: (s: Stay) => void;
  onDelete: (s: Stay) => void;
  onEditOngoing: () => void;
}

export function StayList({
  viewDate,
  loading,
  stays,
  liveStayId,
  ongoing,
  ongoingLabel,
  selected,
  slideDir,
  cardRefs,
  unnamedHint,
  onSelect,
  onEdit,
  onDelete,
  onEditOngoing,
}: StayListProps) {
  const selectedId = selected === 'ongoing' ? undefined : selected?.id;
  // 이름 없는 장소가 여러 곳이어도 점은 첫 카드 하나에만 띄운다
  const hintId = unnamedHint ? stays.find((s) => !s.label && s.id !== liveStayId)?.id : undefined;
  return (
    <div className={`relative ${slideClass(slideDir)}`}>
      <ul className="flex flex-col gap-2">
        {stays.map((s) => {
          // 이어붙여 저장 체류로 흡수된 진행 중 체류면 '진행 중'으로 표시
          const isLive = s.id === liveStayId;
          return (
            <StayCard
              key={s.id}
              title={
                isLive
                  ? s.label
                    ? t.stay.hereNamed(s.label)
                    : t.stay.here
                  : (s.label ?? t.unnamedPlace)
              }
              placeLabel={s.label}
              live={isLive}
              nameHint={s.id === hintId}
              viewDate={viewDate}
              startTs={s.start_ts}
              endTs={s.end_ts}
              lat={s.lat}
              lng={s.lng}
              selected={selectedId === s.id}
              onClick={() => onSelect(selectedId === s.id ? null : s)}
              onEdit={() => onEdit(s)}
              onDelete={() => onDelete(s)}
              cardRef={(el) => {
                if (el) cardRefs.current.set(s.id, el);
                else cardRefs.current.delete(s.id);
              }}
            />
          );
        })}

        {/* 진행 중 카드에 삭제는 없다 — 저장 전이라 지울 row가 없고, 그 자리에 있는 한 재계산으로 곧 다시 뜬다 */}
        {ongoing && (
          <StayCard
            title={ongoingLabel ? t.stay.hereNamed(ongoingLabel) : t.stay.here}
            placeLabel={ongoingLabel}
            live
            viewDate={viewDate}
            startTs={ongoing.startTs}
            endTs={ongoing.endTs}
            lat={ongoing.lat}
            lng={ongoing.lng}
            selected={selected === 'ongoing'}
            onClick={() => onSelect(selected === 'ongoing' ? null : 'ongoing')}
            onEdit={onEditOngoing}
          />
        )}

        {!loading && stays.length === 0 && !ongoing && (
          <li className="p-6 text-center text-sm text-slate-600 dark:text-slate-300">
            {t.common.noStaysOnDate}
          </li>
        )}
      </ul>
      <SelectionMarker className="rounded-[22px] outline outline-2 -outline-offset-2 outline-blue-500 dark:outline-blue-400" />
    </div>
  );
}
