import { useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';

// Android 하드웨어 뒤로가기. onBack이 false(더 닫을 것이 없음)를 돌려주면 종료 대신 백그라운드로 보낸다
export function useBackButton(onBack: () => boolean): void {
  // 등록은 한 번만 하고, 누를 때는 항상 최신 화면 상태를 본 함수를 부른다
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const sub = CapApp.addListener('backButton', () => {
      if (!onBackRef.current()) CapApp.minimizeApp();
    });
    return () => {
      sub.then((s) => s.remove());
    };
  }, []);
}
