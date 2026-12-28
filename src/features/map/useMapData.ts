import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getLabelCoords } from '../../db/labels';
import type { Point } from '../../db/points';
import type { Stay } from '../../db/stays';
import { TIMELINE } from '../../lib/queryKeys';
import type { StayDraft } from '../stays/detectStays';
import type { Selection } from '../stays/selection';
import { collapseStayWindows } from './collapseStayWindows';
import { dropStaleEchoes } from './dropStaleEchoes';

// 지도 궤적 전용 필터 — 실내 저품질 픽스(수십~수백 m 튐)가 선을 삐죽하게 만든다.
// 체류 판정·통계는 원본 그대로 쓰고 표시만 거른다. null = 정보 없음(import 유래)이라 유지
const TRACK_MAX_ACCURACY_M = 35;

// 대표 좌표를 읽기 전의 기본값. 훅 안에서 {}를 쓰면 렌더마다 새 객체가 되어 지도를 다시 그린다
const NO_COORDS: Awaited<ReturnType<typeof getLabelCoords>> = {};

interface MapDataInput {
  points: Point[] | undefined; // 아직 못 읽었으면 undefined
  stays: Stay[];
  ongoing: StayDraft | null;
  selected: Selection;
}

// 하루 기록을 MapView에 넘길 값으로 바꾼다.
// 무관한 리렌더(카드 선택 등)마다 참조가 바뀌면 MapView가 다시 그리므로 궤적·마커·포커스는 memoize한다
export function useMapData({ points, stays, ongoing, selected }: MapDataInput) {
  // 같은 라벨은 항상 대표 좌표 한 점에 표시 — stay별 중심점 산포로 한 장소가 지도에 여러 곳으로 찍히는 것 방지
  const { data: labelCoords = NO_COORDS } = useQuery({
    queryKey: [TIMELINE, 'labelCoords'],
    queryFn: getLabelCoords,
  });
  const snapCoord = useCallback(
    (s: Stay): { lat: number; lng: number } =>
      (s.label ? labelCoords[s.label] : undefined) ?? { lat: s.lat, lng: s.lng },
    [labelCoords],
  );

  // 정확도 필터 → 메아리 드롭 → 체류 창 접기(창 안 점 대신 마커 좌표 한 점)
  const trackPoints = useMemo(() => {
    const usable = dropStaleEchoes(
      (points ?? []).filter((p) => p.accuracy_m == null || p.accuracy_m <= TRACK_MAX_ACCURACY_M),
    );
    const windows = [
      ...stays.map((s) => ({ startTs: s.start_ts, endTs: s.end_ts, ...snapCoord(s) })),
      ...(ongoing
        ? [{ startTs: ongoing.startTs, endTs: ongoing.endTs, lat: ongoing.lat, lng: ongoing.lng }]
        : []),
    ];
    return collapseStayWindows(usable, windows);
  }, [points, stays, ongoing, snapCoord]);

  const stayMarkers = useMemo(
    () => [
      ...stays.map((s) => ({ id: s.id, ...snapCoord(s) })),
      ...(ongoing ? [{ id: null, lat: ongoing.lat, lng: ongoing.lng }] : []),
    ],
    [stays, ongoing, snapCoord],
  );

  const focus = useMemo(() => {
    if (selected === 'ongoing') return ongoing && { lat: ongoing.lat, lng: ongoing.lng };
    return selected && snapCoord(selected);
  }, [selected, ongoing, snapCoord]);

  return { trackPoints, stayMarkers, focus };
}
