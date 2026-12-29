import { useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCollector } from './features/collector/useCollector';
import { PermissionNotice } from './features/collector/PermissionNotice';
import { PermissionSheet } from './features/collector/PermissionSheet';
import { BatterySheet } from './features/collector/BatterySheet';
import { CollectorSheet } from './features/collector/CollectorSheet';
import { StorageSheet } from './features/cleanup/StorageSheet';
import { useAutoCleanup } from './features/cleanup/useAutoCleanup';
import { useDayTimeline } from './features/stays/useDayTimeline';
import { MapView } from './features/map/MapView';
import { useMapData } from './features/map/useMapData';
import { LabelSheet } from './features/stays/LabelSheet';
import { StayList } from './features/stays/StayList';
import type { Selection } from './features/stays/selection';
import { StatsPanel } from './features/stats/StatsPanel';
import { SearchPanel } from './features/search/SearchPanel';
import { CalendarSheet } from './features/calendar/CalendarSheet';
import { SettingsPanel } from './features/settings/SettingsPanel';
import { AppHeader } from './components/AppHeader';
import { BottomNav } from './components/BottomNav';
import { ChevronLeft, ChevronRight } from './components/icons';
import { useBackButton } from './lib/useBackButton';
import { useSwipe } from './lib/useSwipe';
import type { Overlay } from './lib/overlay';
import { TIMELINE } from './lib/queryKeys';
import type { SlideDir } from './lib/slide';
import type { Tab } from './lib/tab';
import { ImportGuideSheet } from './features/import/ImportGuideSheet';
import { useHints } from './features/hints/hints';
import { useImportFile } from './features/import/useImportFile';
import { AboutSheet } from './features/about/AboutSheet';
import { LicensesSheet } from './features/licenses/LicensesSheet';
import { ThemeSheet } from './features/theme/ThemeSheet';
import { LanguageSheet } from './features/language/LanguageSheet';
import { t, useLanguage } from './i18n';
import { UpdateDialog } from './features/update/UpdateDialog';
import { useUpdateProposal } from './features/update/proposal';
import { ReportSheet } from './features/report/ReportSheet';
import { EMPTY_DRAFT } from './features/report/report';
import { BackupSheet } from './features/backup/BackupSheet';
import { addDaysStr, fmtDateWithDay, todayStr } from './lib/date';
import { findNearestLabel } from './db/labels';
import { deleteStay, getDatesWithData, insertStay } from './db/stays';
import type { Stay } from './db/stays';
import { countPoints } from './db/points';

function App() {
  useLanguage();
  const queryClient = useQueryClient();
  const today = todayStr();
  const [date, setDate] = useState(today);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: [TIMELINE] });
  const { isCollecting, error, permStatus, batteryExempt, start, stop, requestBatteryExemption } =
    useCollector(invalidate);
  useAutoCleanup(invalidate);
  const { hints, finishImport, finishFeature } = useHints();
  const { proposal, dismiss: dismissProposal } = useUpdateProposal();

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

  const { data: total = 0 } = useQuery({
    queryKey: [TIMELINE, 'count'],
    queryFn: countPoints,
    refetchInterval: 30_000,
  });

  // 달력 점 표시 — 기록 있는 날 집합
  const { data: dataDays = [] } = useQuery({
    queryKey: [TIMELINE, 'dataDays'],
    queryFn: getDatesWithData,
  });
  const dataDaySet = useMemo(() => new Set(dataDays), [dataDays]);

  const [tab, setTab] = useState<Tab>('home');
  // 한 번에 하나만 열린다(Overlay 참고).
  // labelTarget은 열림 여부가 아니라 대상 Stay를 담으므로 별도 유지
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [labelTarget, setLabelTarget] = useState<Stay | null>(null);
  const [reportDraft, setReportDraft] = useState(EMPTY_DRAFT);
  const [selected, setSelected] = useState<Selection>(null);
  const { trackPoints, stayMarkers, focus } = useMapData({
    points: data?.points,
    stays,
    ongoing,
    selected,
  });
  // 날짜 변경 방향 — 새 날짜 콘텐츠가 이동 방향에서 밀려 들어오는 애니메이션에 쓴다 (초기 로드엔 없음)
  const [slideDir, setSlideDir] = useState<SlideDir>(null);
  const cardRefs = useRef(new Map<number, HTMLLIElement>());

  const { importing, onImportFile } = useImportFile(invalidate);
  const fileRef = useRef<HTMLInputElement>(null);
  // 다른 화면이나 시트를 보는 중이면 홈으로 돌아온 뒤에 제안한다. 설치하면 앱이 꺼지므로 가져오는 중에도 미룬다
  const showProposal = proposal !== null && tab === 'home' && !overlay && !labelTarget && !importing;

  // 뒤로가기: 열린 시트를 닫고, 다른 탭이면 홈으로, 홈이면 앱을 백그라운드로
  useBackButton(() => {
    if (labelTarget) {
      setLabelTarget(null);
      return true;
    }
    if (overlay) {
      // 라이선스는 앱 정보에서 열므로 앱 정보로 돌아간다
      setOverlay(overlay === 'licenses' ? 'about' : null);
      return true;
    }
    if (showProposal) {
      dismissProposal();
      return true;
    }
    if (tab !== 'home') {
      setTab('home');
      return true;
    }
    return false;
  });

  // 날짜를 옮기면 이전 날짜의 선택이 남지 않게 함께 해제한다
  const changeDate = (d: string) => {
    setSlideDir(d > date ? 'next' : 'prev');
    setSelected(null);
    setDate(d);
  };

  // 설정 항목을 열면 그 항목의 빨간 점을 없앤다
  const openSetting = (o: Overlay) => {
    if (o === 'importGuide') finishImport();
    if (o === 'theme' || o === 'about') finishFeature(o);
    setOverlay(o);
  };

  // 이름 없는 장소의 '수정'을 한 번 누르면 이름을 붙이는 방법을 안 것이므로 빨간 점을 없앤다
  const openLabel = (s: Stay) => {
    if (!s.label) finishFeature('unnamed');
    setLabelTarget(s);
  };

  // 켠 뒤 배터리 최적화 제외가 필요하면 이유부터 설명한다. 그 사이 다른 시트를 열었으면 덮지 않는다
  const startCollecting = async () => {
    if (await start()) setOverlay((o) => o ?? 'batteryRationale');
  };

  // 수집 시작과 권한 다시 요청: 이미 '항상 허용'이면 바로 시작, 아니면 사전 고지(U9)부터
  const handleStartRequest = () => {
    if (permStatus === 'always') {
      setOverlay(null);
      void startCollecting();
    } else {
      setOverlay('permRationale');
    }
  };

  // 왼쪽 스와이프 = 다음날(미래는 ▶ 버튼과 동일하게 차단), 오른쪽 스와이프 = 전날
  const swipeDate = useSwipe(
    () => {
      if (date < today) changeDate(addDaysStr(date, 1));
    },
    () => changeDate(addDaysStr(date, -1)),
  );

  const onStayTap = (id: number) => {
    const stay = stays.find((s) => s.id === id);
    if (!stay) return;
    setSelected(stay);
    cardRefs.current.get(id)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const onDelete = async (s: Stay) => {
    if (!window.confirm(t.home.confirmDelete)) return;
    await deleteStay(s.id);
    setSelected(null);
    invalidate();
  };

  // 진행 중(저장 전) 카드의 '수정': 이미 체류 자격(≥minDuration)을 갖춘 클러스터를
  // 지금 체류로 확정해 그 stay로 라벨 시트를 연다. 저장 뒤엔 다음 재계산이 liveStayId로
  // 인수해 계속 '진행 중'으로 연장되므로 중복 카드는 생기지 않는다.
  const onLabelOngoing = async () => {
    if (!ongoing) return;
    const label = await findNearestLabel(ongoing.lat, ongoing.lng);
    const id = await insertStay({
      start_ts: ongoing.startTs,
      end_ts: ongoing.endTs,
      lat: ongoing.lat,
      lng: ongoing.lng,
      label,
      source: 'collector',
    });
    setSelected(null);
    openLabel({
      id,
      start_ts: ongoing.startTs,
      end_ts: ongoing.endTs,
      lat: ongoing.lat,
      lng: ongoing.lng,
      label,
      source: 'collector',
      deleted: 0,
    });
    invalidate();
  };

  const navHints: Partial<Record<Tab, string>> = {
    stats: hints.features.some((f) => f.startsWith('stats.')) ? t.nav.unseenStats : undefined,
    settings: hints.importGuide
      ? t.nav.importGuide
      : hints.features.some((f) => f === 'theme' || f === 'about')
        ? t.common.newGuide
        : undefined,
  };

  return (
    <div className="flex h-full flex-col text-slate-900 glass-page dark:text-slate-100">
      {/* 스크롤 칸 — 아래쪽 끝이 네비게이션 칸의 위쪽 끝과 맞닿아 막대가 목록을 가리지 않는다 */}
      <main className="relative min-h-0 grow [container-type:size]">
        {/* 다른 탭에서도 지도 크기와 스크롤 위치가 남도록 없애지 않고 보이지 않게만 한다 */}
        <div
          className={`absolute inset-0 overflow-y-auto overflow-x-hidden overscroll-contain ${tab === 'home' ? '' : 'invisible'}`}
        >
          <div className="home-layout flex min-h-full flex-col gap-3 px-4 pb-3 pt-4 short:pt-2 wide:grid wide:gap-x-4 wide:gap-y-0">
            <AppHeader
              isCollecting={isCollecting}
              onTitleTap={() => changeDate(today)}
              onStatusTap={() => setOverlay('collector')}
            />

            {error && (
              <p className="rounded-[18px] bg-red-100 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
                {error}
              </p>
            )}

            <PermissionNotice
              isCollecting={isCollecting}
              permStatus={permStatus}
              onRequest={handleStartRequest}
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
                onClick={() => changeDate(addDaysStr(date, -1))}
                aria-label={t.home.prevDay}
                className="px-4 py-3"
              >
                <ChevronLeft />
              </button>
              <button
                type="button"
                onClick={() => setOverlay('calendar')}
                className="grow self-stretch text-sm font-semibold"
              >
                {fmtDateWithDay(date)}
                {date === today && <span className="ml-1 text-blue-700 dark:text-blue-300">{t.home.todayMark}</span>}
              </button>
              <button
                type="button"
                onClick={() => changeDate(addDaysStr(date, 1))}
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
                onSelect={setSelected}
                unnamedHint={hints.features.includes('unnamed')}
                onEdit={openLabel}
                onDelete={onDelete}
                onEditOngoing={onLabelOngoing}
              />
            </div>
          </div>
        </div>
        {tab === 'stats' && <StatsPanel hints={hints.features} onSeen={finishFeature} />}
        {tab === 'search' && (
          <SearchPanel
            onPickDate={(d) => {
              changeDate(d);
              setTab('home');
            }}
          />
        )}
        {tab === 'settings' && (
          <SettingsPanel importing={importing} hints={hints} onOpen={openSetting} />
        )}
      </main>
      <BottomNav current={tab} hints={navHints} onSelect={setTab} />

      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={onImportFile}
      />

      {overlay === 'calendar' && (
        <CalendarSheet
          value={date}
          today={today}
          dataDays={dataDaySet}
          onPick={(d) => {
            changeDate(d);
            setOverlay(null);
          }}
          onClose={() => setOverlay(null)}
        />
      )}
      {overlay === 'importGuide' && (
        <ImportGuideSheet
          onPickFile={() => {
            setOverlay(null);
            fileRef.current?.click();
          }}
          onClose={() => setOverlay(null)}
        />
      )}
      {overlay === 'permRationale' && (
        <PermissionSheet
          onConfirm={() => {
            setOverlay(null);
            void startCollecting();
          }}
          onClose={() => setOverlay(null)}
        />
      )}
      {overlay === 'batteryRationale' && (
        <BatterySheet
          onConfirm={() => {
            setOverlay(null);
            void requestBatteryExemption();
          }}
          onClose={() => setOverlay(null)}
        />
      )}
      {overlay === 'collector' && (
        <CollectorSheet
          isCollecting={isCollecting}
          permStatus={permStatus}
          batteryExempt={batteryExempt}
          totalPoints={total}
          onStart={handleStartRequest}
          onStop={() => {
            void stop();
            setOverlay(null);
          }}
          onBattery={() => setOverlay('batteryRationale')}
          onClose={() => setOverlay(null)}
        />
      )}
      {overlay === 'backup' && <BackupSheet onClose={() => setOverlay(null)} />}
      {overlay === 'about' && <AboutSheet onLicenses={() => setOverlay('licenses')} onClose={() => setOverlay(null)} />}
      {overlay === 'licenses' && <LicensesSheet onClose={() => setOverlay('about')} />}
      {overlay === 'storage' && <StorageSheet onClose={() => setOverlay(null)} />}
      {overlay === 'theme' && <ThemeSheet onClose={() => setOverlay(null)} />}
      {overlay === 'language' && <LanguageSheet onClose={() => setOverlay(null)} />}
      {overlay === 'report' && (
        <ReportSheet draft={reportDraft} onDraftChange={setReportDraft} onClose={() => setOverlay(null)} />
      )}
      {showProposal && <UpdateDialog proposal={proposal} onClose={dismissProposal} />}
      {labelTarget && <LabelSheet stay={labelTarget} onClose={() => setLabelTarget(null)} />}
    </div>
  );
}

export default App;
