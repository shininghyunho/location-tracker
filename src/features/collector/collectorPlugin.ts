import { registerPlugin } from '@capacitor/core';
import type { PluginListenerHandle } from '@capacitor/core';

// 'always' = 항상 허용, 'whenInUse' = 앱 사용 중에만 허용, 'notDetermined' = 아직 묻지 않음
export type LocationPermission = 'always' | 'whenInUse' | 'denied' | 'notDetermined';

export interface CollectorStatus {
  enabled: boolean;
  permission: LocationPermission;
  batteryExempt: boolean; // 배터리 최적화 제외 여부. 제외돼야 멈춘 수집을 화면 없이 다시 시작할 수 있다
}

// 네이티브 구현은 android의 CollectorPlugin.java. 위치 저장과 재시작은 네이티브가 화면 없이 처리한다
interface CollectorPlugin {
  getStatus(): Promise<CollectorStatus>;
  requestPermission(): Promise<CollectorStatus>;
  start(): Promise<CollectorStatus>;
  stop(): Promise<CollectorStatus>;
  // OS 요청 창만 띄운다. 결과는 앱으로 돌아올 때 statusChange로 온다
  requestBatteryExemption(): Promise<void>;
  getCurrentPosition(): Promise<{ lat: number; lng: number }>;
  addListener(event: 'saved', fn: () => void): Promise<PluginListenerHandle>;
  addListener(event: 'statusChange', fn: (status: CollectorStatus) => void): Promise<PluginListenerHandle>;
}

export const Collector = registerPlugin<CollectorPlugin>('Collector');
