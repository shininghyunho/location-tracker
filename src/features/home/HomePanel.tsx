import { useMemo, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AppHeader } from '../../components/AppHeader';
import { ChevronLeft, ChevronRight } from '../../components/icons';
import { deleteStay } from '../../db/stays';
import type { Stay } from '../../db/stays';
import { t } from '../../i18n';
import { addDaysStr, fmtDateWithDay, todayStr } from '../../lib/date';
import type { Overlay } from '../../lib/overlay';
import { TIMELINE } from '../../lib/queryKeys';
import type { SlideDir } from '../../lib/slide';
import { useSwipe } from '../../lib/useSwipe';
import type { LocationPermission } from '../collector/collectorPlugin';
import { PermissionNotice } from '../collector/PermissionNotice';
import type { ImportProgress } from '../import/importTimeline';
import { MapView } from '../map/MapView';
import { useMapData } from '../map/useMapData';
import { findNearestLabel } from '../stays/nearestLabel';
import { saveOngoing } from '../stays/recomputeStays';
import type { Selection } from '../stays/selection';
import { StayList } from '../stays/StayList';
import { useDayTimeline } from '../stays/useDayTimeline';

interface HomePanelProps {
  visible: boolean;
  date: string;
  slideDir: SlideDir;
  selected: Selection;
  isCollecting: boolean;
  error: string | null;
  permStatus: LocationPermission | null;
  importing: ImportProgress | null;
  unnamedHint: boolean;
  onDateChange: (date: string) => void;
  onSelect: (s: Selection) => void;
  onStartRequest: () => void;
  onOpen: (o: Overlay) => void;
  onEdit: (s: Stay) => void;
}

export function HomePanel({
  visible,
  date,
  slideDir,
  selected,
  isCollecting,
  error,
  permStatus,
  importing,
  unnamedHint,
  onDateChange,
  onSelect,
  onStartRequest,
  onOpen,
  onEdit,
}: HomePanelProps) {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: [TIMELINE] });
  const today = todayStr();

  const { data, isPending } = useDayTimeline(date);
  const stays = useMemo(() => data?.stays ?? [], [data]);
  // 진행 중 클러스터는 아직 저장 전이라 별도 표시 — 걸친 날짜(시작일~오늘) 모두에 띄운다.
  // 오늘로만 한정하면 자정 넘긴 체류(집 귀가 등)가 시작일 화면에서 사라진다
  const ongoing =
    data?.ongoing != null && data.ongoing.startTs.slice(0, 10) <= date && date <= today
      ? data.ongoing
      : null;
  // 블랙아웃을 이어붙여 저장 체류로 흡수된 '진행 중' 체류 — 그 카드를 진행 중으로 그린다.
  // 저장 체류는 걸친 날짜에만 조회되므로(getStaysByDate overlap) 날짜 게이트가 따로 필요 없다
  const liveStayId = data?.liveStayId ?? null;

  // 진행 중 위치가 저장된 장소 반경 안이면 '집(현재 위치)'처럼 이름으로 표기 — F5와 같은 findNearestLabel 재사용
  const { data: ongoingLabel = null } = useQuery({
    queryKey: [TIMELINE, 'ongoingLabel', ongoing?.lat, ongoing?.lng],
    queryFn: () => findNearestLabel(ongoing!.lat, ongoing!.lng),
    enabled: ongoing !== null,
  });

  const { trackPoints, stayMarkers, focus } = useMapData({
    points: data?.points,
    stays,
    ongoing,
    selected,
  });
  const cardRefs = useRef(new Map<number, HTMLLIElement>());

  // 왼쪽 스와이프 = 다음날(미래는 ▶ 버튼과 동일하게 차단), 오른쪽 스와이프 = 전날
  const swipeDate = useSwipe(
    () => {
      if (date < today) onDateChange(addDaysStr(date, 1));
    },
    () => onDateChange(addDaysStr(date, -1)),
  );

  const onStayTap = (id: number) => {
    const stay = stays.find((s) => s.id === id);
    if (!stay) return;
    onSelect(stay);
    cardRefs.current.get(id)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const onDelete = async (s: Stay) => {
    if (!window.confirm(t.home.confirmDelete)) return;
    await deleteStay(s.id);
    onSelect(null);
    invalidate();
  };

  // 진행 중(저장 전) 카드의 '수정': 이미 체류 자격(≥minDuration)을 갖춘 클러스터를
  // 지금 체류로 확정해 그 stay로 라벨 시트를 연다. 저장 뒤엔 다음 재계산이 liveStayId로
  // 인수해 계속 '진행 중'으로 연장되므로 중복 카드는 생기지 않는다.
  const onLabelOngoing = async () => {
    if (!ongoing) return;
    const stay = await saveOngoing(ongoing);
    onSelect(null);
    onEdit(stay);
    invalidate();
  };

  // 다른 탭에서도 지도 크기와 스크롤 위치가 남도록 없애지 않고 보이지 않게만 한다
  return (
    <div
      className={`absolute inset-0 overflow-y-auto overflow-x-hidden overscroll-contain ${visible ? '' : 'invisible'}`}
    >
      <div className="home-layout flex min-h-full flex-col gap-3 px-4 pb-3 pt-4 short:pt-2 wide:grid wide:gap-x-4 wide:gap-y-0">
        <AppHeader
          isCollecting={isCollecting}
          onTitleTap={() => onDateChange(today)}
          onStatusTap={() => onOpen('collector')}
        />

        {error && (
          <p className="rounded-[18px] bg-red-100 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
            {error}
          </p>
        )}

        <PermissionNotice
          isCollecting={isCollecting}
          permStatus={permStatus}
          onRequest={onStartRequest}
        />

        {importing && (
          <p className="rounded-[18px] bg-blue-100 p-3 text-sm text-blue-700 dark:bg-blue-950 dark:text-blue-300">
            {t.home.importing}{' '}
            {importing.total > 0 && `${Math.round((importing.done / importing.total) * 100)}%`}
          </p>
        )}

        <div
          {...swipeDate}
          className="flex items-center justify-between rounded-full glass"
        >
          <button
            type="button"
            onClick={() => onDateChange(addDaysStr(date, -1))}
            aria-label={t.home.prevDay}
            className="px-4 py-3"
          >
            <ChevronLeft />
          </button>
          <button
            type="button"
            onClick={() => onOpen('calendar')}
            className="grow self-stretch text-sm font-semibold"
          >
            {fmtDateWithDay(date)}
            {date === today && <span className="ms-1 text-blue-700 dark:text-blue-300">{t.home.todayMark}</span>}
          </button>
          <button
            type="button"
            onClick={() => onDateChange(addDaysStr(date, 1))}
            disabled={date >= today}
            aria-label={t.home.nextDay}
            className="px-4 py-3 disabled:opacity-35"
          >
            <ChevronRight />
          </button>
        </div>

        <MapView
          trackPoints={trackPoints}
          stays={stayMarkers}
          focus={focus}
          fitKey={date}
          onStayTap={onStayTap}
        />

        {/* grow로 남는 세로 공간까지 채워 카드 아래 빈 영역도 스와이프 대상이 되게 한다 */}
        <div {...swipeDate} className="grow overflow-hidden">
          {/* key={date}로 remount → 날짜가 바뀔 때마다 이동 방향의 slide-in이 한 번 재생된다 */}
          <StayList
            key={date}
            viewDate={date}
            loading={isPending}
            stays={stays}
            liveStayId={liveStayId}
            ongoing={ongoing}
            ongoingLabel={ongoingLabel}
            selected={selected}
            slideDir={slideDir}
            cardRefs={cardRefs}
            onSelect={onSelect}
            unnamedHint={unnamedHint}
            onEdit={onEdit}
            onDelete={onDelete}
            onEditOngoing={onLabelOngoing}
          />
        </div>
      </div>
    </div>
  );
}
