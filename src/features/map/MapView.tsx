import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import BackgroundGeolocation from '@transistorsoft/capacitor-background-geolocation';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface LatLng {
  lat: number;
  lng: number;
}

// id가 null이면 아직 저장 전인 '지금 여기' 마커 — 탭 대상이 아니다
export interface StayMarker extends LatLng {
  id: number | null;
}

interface MapViewProps {
  trackPoints: LatLng[]; // 하루치 이동 궤적 (polyline)
  stays: StayMarker[]; // 체류 지점 (marker)
  focus: LatLng | null; // 선택된 stay — 바뀌면 지도를 그 위치로 이동
  fitKey: string; // 화면 문맥(날짜) — 이것이 바뀔 때만 전체 범위로 카메라 이동
  onStayTap: (id: number) => void;
}

const SEOUL: L.LatLngTuple = [37.5665, 126.978];
const FOCUS_ZOOM = 16;
const FIT_OPTS = { padding: [24, 24] as L.PointTuple, maxZoom: 17 };
// 기본 flyTo는 거리 비례로 수 초씩 걸려 카드 탭 반응이 굼뜨다 — 고정 단축
const FLY_OPTS = { duration: 1.0 };

// circleMarker(SVG)는 줌 애니메이션 중 레이어째 CSS scale돼 화면을 덮을 만큼 커진다 — 픽셀 고정 divIcon 사용
const STAY_ICON = L.divIcon({
  className: '',
  html: '<div style="width:18px;height:18px;border-radius:50%;background:#ef4444;border:2.5px solid #b91c1c;opacity:0.9"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

// 체류 마커(18px 빨강)와 같은 좌표에 겹쳐도 둘 다 읽히게 — 더 작게, 흰 테두리로 구분(궤적 파란 선 위에서도)
const MY_LOC_ICON = L.divIcon({
  className: '',
  html: '<div style="width:16px;height:16px;border-radius:50%;background:#2563eb;border:3px solid #fff;box-shadow:0 0 4px rgba(0,0,0,0.4)"></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

export function MapView({
  trackPoints,
  stays,
  focus,
  fitKey,
  onStayTap,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  // 마커 클릭이 항상 최신 핸들러를 부르게 ref로 우회 — 핸들러가 바뀔 때마다 레이어를 다시 그리지 않기 위해
  const onStayTapRef = useRef(onStayTap);
  onStayTapRef.current = onStayTap;
  // 포커스 해제 시 하루 전체 범위로 돌아가기 위해 마지막 bounds를 기억한다
  const boundsRef = useRef<L.LatLngBounds | null>(null);
  const hadFocusRef = useRef(false);
  // 주기 재조회(30초 refetch·수집 invalidate)로 데이터만 바뀐 갱신엔 카메라를 안 움직인다 —
  // fitBounds는 날짜당 최초 데이터 도착 때 한 번만. 실제 fit 성공 시에만 key를 소비해
  // 빈 날짜에 나중에 데이터가 생기는 경우도 커버한다
  const lastFitRef = useRef<string | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, { attributionControl: false }).setView(SEOUL, 12);
    L.control.attribution({ prefix: false }).addTo(map);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    // 폴드를 접고 펴거나 폰을 돌려 지도 너비가 바뀌면 하루 전체 범위를 다시 맞춘다.
    // 높이만 바뀔 때(키보드)와 장소를 골라 보는 중에는 카메라를 그대로 둔다
    map.on('resize', (e: L.ResizeEvent) => {
      if (e.newSize.x !== e.oldSize.x && boundsRef.current && !hadFocusRef.current)
        map.fitBounds(boundsRef.current, { ...FIT_OPTS, animate: false });
    });
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    const fitOnce = () => {
      if (boundsRef.current && lastFitRef.current !== fitKey) {
        map.fitBounds(boundsRef.current, FIT_OPTS);
        lastFitRef.current = fitKey;
      }
    };

    layer.clearLayers();

    if (trackPoints.length > 1) {
      L.polyline(
        trackPoints.map((p) => [p.lat, p.lng] as L.LatLngTuple),
        { color: '#3b82f6', weight: 3 },
      ).addTo(layer);
    }
    // 기본 마커 아이콘은 번들러에서 이미지 경로가 깨지므로 divIcon을 쓴다
    for (const s of stays) {
      const marker = L.marker([s.lat, s.lng], { icon: STAY_ICON }).addTo(layer);
      if (s.id !== null) {
        const id = s.id;
        marker.on('click', () => onStayTapRef.current(id));
      }
    }

    const all = [...trackPoints, ...stays];
    boundsRef.current = all.length > 0 ? L.latLngBounds(all.map((p) => [p.lat, p.lng] as L.LatLngTuple)) : null;
    fitOnce();
  }, [fitKey, trackPoints, stays]);

  // flyTo 비행 중엔 렌더러 컨테이너가 매 프레임 CSS scale돼 궤적 선이 화면을 덮는다
  // (CSS 줌 전환과 별개 경로라 zoom-anim 클래스가 안 붙음) — 비행 동안만 벡터 팬을 숨긴다
  const flyWithTrackHidden = (fly: (map: L.Map) => void) => {
    const map = mapRef.current;
    if (!map) return;
    const pane = map.getPane('overlayPane');
    if (pane) {
      pane.style.visibility = 'hidden';
      const show = () => {
        pane.style.visibility = '';
      };
      map.once('moveend', show);
      window.setTimeout(show, 1500); // 뷰 변화가 없어 moveend가 안 오는 경우 안전장치
    }
    fly(map);
  };

  const [locating, setLocating] = useState(false);
  // 데이터 레이어(layer) 밖에 직접 얹는다 — 30초 재조회의 clearLayers에 지워지지 않게
  const myLocRef = useRef<L.Marker | null>(null);

  // 스냅샷 위치라 날짜가 바뀌면 거짓 정보 — 날짜 전환 시 제거
  useEffect(() => {
    myLocRef.current?.remove();
    myLocRef.current = null;
  }, [fitKey]);

  const showMyLocation = (lat: number, lng: number) => {
    const map = mapRef.current;
    if (!map) return;
    if (myLocRef.current) myLocRef.current.setLatLng([lat, lng]);
    else
      myLocRef.current = L.marker([lat, lng], {
        icon: MY_LOC_ICON,
        zIndexOffset: 1000,
        interactive: false, // 아래 깔린 체류 마커의 탭을 막지 않는다
      }).addTo(map);
    flyWithTrackHidden((m) => m.flyTo([lat, lng], FOCUS_ZOOM, FLY_OPTS));
  };

  const onMyLocation = async () => {
    setLocating(true);
    try {
      if (Capacitor.isNativePlatform()) {
        // persist: false — 버튼 조회로 points 데이터를 오염시키지 않는다
        const loc = await BackgroundGeolocation.getCurrentPosition({ samples: 1, timeout: 30, persist: false });
        showMyLocation(loc.coords.latitude, loc.coords.longitude);
      } else {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10_000 }),
        );
        showMyLocation(pos.coords.latitude, pos.coords.longitude);
      }
    } catch {
      // 위치 조회 실패(권한 거부·타임아웃)는 조용히 무시
    } finally {
      setLocating(false);
    }
  };

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (focus) {
      hadFocusRef.current = true;
      flyWithTrackHidden((m) => m.flyTo([focus.lat, focus.lng], FOCUS_ZOOM, FLY_OPTS));
    } else if (hadFocusRef.current) {
      // 선택 해제 → 하루 전체 범위로 복귀 (최초 마운트 땐 발동하지 않는다)
      hadFocusRef.current = false;
      if (boundsRef.current) flyWithTrackHidden((m) => m.flyToBounds(boundsRef.current!, { ...FIT_OPTS, ...FLY_OPTS }));
    }
  }, [focus]);

  return (
    // 페인트 격리 — Android WebView가 leaflet 변환 레이어 탓에 스크롤 밖 영역을 백화시키는 문제 방지
    <div className="home-map glass-map relative [contain:paint] [transform:translateZ(0)]">
      <div ref={containerRef} className="h-64 w-full rounded-[28px] short:h-36 tall:h-[42cqh] wide:h-[calc(100cqh-1.75rem)]" />
      <button
        type="button"
        onClick={onMyLocation}
        disabled={locating}
        aria-label="내 위치"
        className={`glass glass-press absolute right-2.5 top-2.5 z-map-control rounded-full p-2.5 text-slate-900 disabled:text-slate-400 dark:text-slate-100 dark:disabled:text-slate-500 ${
          locating ? 'animate-pulse' : ''
        }`}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
          <path d="M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm8.94 3c-.46-4.17-3.77-7.48-7.94-7.94V1h-2v2.06C6.83 3.52 3.52 6.83 3.06 11H1v2h2.06c.46 4.17 3.77 7.48 7.94 7.94V23h2v-2.06c4.17-.46 7.48-3.77 7.94-7.94H23v-2h-2.06zM12 19c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z" />
        </svg>
      </button>
    </div>
  );
}
