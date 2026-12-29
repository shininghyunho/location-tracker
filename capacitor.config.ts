import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.choi.locationtracker',
  appName: '위치트래커',
  webDir: 'dist',
  // 기본값(debug)은 디버그 빌드에서 DB 조회 결과(장소 이름·좌표)를 logcat에 그대로 출력한다.
  // 디버그 APK로 배포하므로 끈다. console 출력(appLog 포함)도 logcat에 나오지 않는다
  loggingBehavior: 'none',
  android: {
    flavor: 'github', // npx cap run이 빌드할 종류 (android/app/build.gradle의 productFlavors)
    // background-geolocation 요구사항: 없으면 백그라운드 5분 뒤 위치 갱신이 멈춘다
    // https://github.com/capacitor-community/background-geolocation/issues/89
    useLegacyBridge: true,
    // OpenStreetMap은 지도를 요청하는 앱의 이름을 User-Agent에 밝히라고 요구한다. 없으면 예고 없이 차단될 수 있다
    // https://operations.osmfoundation.org/policies/tiles/
    appendUserAgent: 'LocationTracker (+https://github.com/shininghyunho/location-tracker)',
  },
};

export default config;
