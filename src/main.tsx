import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Capacitor } from '@capacitor/core';
import './index.css';
import App from './App.tsx';
import { ErrorBoundary } from './features/crash/ErrorBoundary';
import { applyLanguage } from './i18n';
import { syncNativeLanguage } from './i18n/nativeLanguage';
import { applyTheme } from './lib/theme';
import { logUncaughtErrors } from './lib/uncaughtErrors';

logUncaughtErrors();
applyTheme();
applyLanguage();
syncNativeLanguage();

const queryClient = new QueryClient();

async function bootstrap() {
  // 웹 개발 서버에서만 가짜 하루 데이터를 넣는다 (동적 import라 프로덕션 번들엔 제외)
  if (import.meta.env.DEV && !Capacitor.isNativePlatform()) {
    // ?demo = README 캡처용 일주일치 데모, 기본은 체류 판정 검증용 하루 시나리오
    if (new URLSearchParams(window.location.search).has('demo')) {
      const { seedDemoWeek } = await import('./dev/seedDemoWeek');
      await seedDemoWeek();
    } else {
      const { seedDevPoints } = await import('./dev/seedPoints');
      await seedDevPoints();
    }
  }

  const render = () =>
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <QueryClientProvider client={queryClient}>
          <ErrorBoundary>
            <App />
          </ErrorBoundary>
        </QueryClientProvider>
      </StrictMode>,
    );

  // 폰 성능 측정용 빌드(runDevice.mjs). 일반 빌드에는 들어가지 않는다
  if (import.meta.env.MODE === 'bench') {
    const { runBench } = await import('./dev/bench/device');
    return runBench(queryClient, render);
  }
  render();
}

void bootstrap();
