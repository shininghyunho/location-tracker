import { useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCollector } from './features/collector/useCollector';
import { PermissionSheet } from './features/collector/PermissionSheet';
import { BatterySheet } from './features/collector/BatterySheet';
import { CollectorSheet } from './features/collector/CollectorSheet';
import { StorageSheet } from './features/cleanup/StorageSheet';
import { useAutoCleanup } from './features/cleanup/useAutoCleanup';
import { LabelSheet } from './features/stays/LabelSheet';
import type { Selection } from './features/stays/selection';
import { HomePanel } from './features/home/HomePanel';
import { StatsPanel } from './features/stats/StatsPanel';
import { SearchPanel } from './features/search/SearchPanel';
import { CalendarSheet } from './features/calendar/CalendarSheet';
import { SettingsPanel } from './features/settings/SettingsPanel';
import { BottomNav } from './components/BottomNav';
import { useBackButton } from './lib/useBackButton';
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
import { todayStr } from './lib/date';
import { getDatesWithData } from './db/stays';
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
  // 날짜 변경 방향 — 새 날짜 콘텐츠가 이동 방향에서 밀려 들어오는 애니메이션에 쓴다 (초기 로드엔 없음)
  const [slideDir, setSlideDir] = useState<SlideDir>(null);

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
        <HomePanel
          visible={tab === 'home'}
          date={date}
          slideDir={slideDir}
          selected={selected}
          isCollecting={isCollecting}
          error={error}
          permStatus={permStatus}
          importing={importing}
          unnamedHint={hints.features.includes('unnamed')}
          onDateChange={changeDate}
          onSelect={setSelected}
          onStartRequest={handleStartRequest}
          onOpen={setOverlay}
          onEdit={openLabel}
        />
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
