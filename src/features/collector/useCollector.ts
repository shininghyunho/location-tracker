import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { appLog } from '../../lib/appLog';
import { Collector } from './collectorPlugin';
import type { CollectorStatus, LocationPermission } from './collectorPlugin';
import { drainBacklog } from './drainBacklog';
import { t } from '../../i18n';

const isNative = Capacitor.isNativePlatform();

function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

export function useCollector(onPointSaved: () => void) {
  const [isCollecting, setIsCollecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // 위치 권한 상태 — 온보딩 안내/거부 복구 UI 분기에 쓴다 (null = 아직 미확인, 웹)
  const [permStatus, setPermStatus] = useState<LocationPermission | null>(null);
  // 배터리 최적화 제외 여부 (null = 아직 미확인, 웹)
  const [batteryExempt, setBatteryExempt] = useState<boolean | null>(null);
  const drainingRef = useRef(false);
  const legacyDoneRef = useRef(false);

  function applyStatus(status: CollectorStatus) {
    setIsCollecting(status.enabled);
    setPermStatus(status.permission);
    setBatteryExempt(status.batteryExempt);
  }

  // 저장 주체는 네이티브 SQLite다 — 앱이 죽어 있는 동안의 위치도 거기 쌓인다.
  // 회수는 "옮긴 레코드만 삭제"라서, 회수 도중 새로 쌓인 레코드를 지우지 않는다.
  async function drain() {
    if (drainingRef.current) return;
    drainingRef.current = true;
    try {
      // 체류 판정은 시간순으로 이어서 계산하므로 이전 SDK가 남긴 과거 기록을 먼저 옮긴다.
      // 실패해도 새 기록은 옮긴다
      if (!legacyDoneRef.current) {
        try {
          await drainBacklog('legacy', onPointSaved);
          legacyDoneRef.current = true;
        } catch (e) {
          void appLog('error', 'drainLegacy', errMsg(e));
        }
      }
      await drainBacklog('collector', onPointSaved);
    } catch (e) {
      setError(errMsg(e));
      void appLog('error', 'drain', errMsg(e));
    } finally {
      drainingRef.current = false;
    }
  }

  useEffect(() => {
    if (!isNative) return;

    const savedSub = Collector.addListener('saved', () => void drain());
    // 설정에서 권한을 바꾸고 돌아오면 배너가 즉시 바뀌도록 구독
    const statusSub = Collector.addListener('statusChange', applyStatus);
    Collector.getStatus()
      .then(applyStatus)
      .catch((e) => {
        setError(errMsg(e));
        void appLog('error', 'status', errMsg(e));
      });
    // 앱이 꺼져 있던 동안의 백로그 회수. 수집을 꺼 둔 상태여도 끄기 전에 쌓인 기록이 있을 수 있다
    void drain();

    return () => {
      void savedSub.then((s) => s.remove());
      void statusSub.then((s) => s.remove());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 사전 고지에서 '동의하고 계속'을 누른 뒤 호출된다(App이 권한 안내 UI를 담당).
  // 거부 복구용 '권한 다시 요청'도 같은 경로 — 권한 재요청이 OS 흐름을 다시 태운다.
  // 켜졌지만 배터리 최적화 대상이라 제외를 요청해야 하면 true를 돌려준다.
  async function start(): Promise<boolean> {
    setError(null);
    if (!isNative) {
      setError(t.collector.webOnly);
      return false;
    }
    try {
      const { permission } = await Collector.requestPermission();
      setPermStatus(permission);
      // 위치 권한 자체가 없으면 수집기를 켜지 않는다 — App이 permStatus로 거부 배너를 띄운다
      if (permission === 'denied' || permission === 'notDetermined') {
        void appLog('warn', 'collector', `위치 권한 거부 (${permission})`);
        return false;
      }
      // Android 13+: 포그라운드 서비스 알림 표시에 알림 권한이 필요
      const noti = await LocalNotifications.checkPermissions();
      if (noti.display !== 'granted') await LocalNotifications.requestPermissions();

      // whenInUse여도 켠다 — 앱을 쓰는 동안의 수집은 된다
      const status = await Collector.start();
      applyStatus(status);
      void appLog('info', 'collector', `수집 시작 (권한 ${permission})`);
      return !status.batteryExempt;
    } catch (e) {
      setError(errMsg(e));
      void appLog('error', 'start', errMsg(e));
      return false;
    }
  }

  async function requestBatteryExemption() {
    try {
      await Collector.requestBatteryExemption();
    } catch (e) {
      setError(errMsg(e));
      void appLog('error', 'battery', errMsg(e));
    }
  }

  async function stop() {
    if (isNative) await Collector.stop();
    setIsCollecting(false);
    void appLog('info', 'collector', '수집 중지');
  }

  return { isCollecting, error, permStatus, batteryExempt, start, stop, requestBatteryExemption };
}
