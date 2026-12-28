/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // 앱 내 테마 3택(시스템/라이트/다크) — OS 미디어쿼리 대신 html.dark 클래스로 판정
  darkMode: 'selector',
  theme: {
    extend: {
      // 폰을 세로로 든 기본 화면이 아닐 때만 배치를 바꾼다 (ADR-020)
      screens: {
        wide: { raw: '(min-width: 600px) and (orientation: landscape)' }, // 펼친 폴드·가로로 든 폰: 지도와 목록을 나란히
        tall: { raw: '(min-width: 600px) and (orientation: portrait)' }, // 세로로 든 펼친 폴드·태블릿: 한 줄, 지도만 크게
        short: { raw: '(max-width: 599px) and (max-height: 560px)' }, // 플립 커버 화면: 지도와 여백을 줄인다
      },
      // 겹치는 순서. 숫자가 클수록 위에 보인다. Leaflet이 지도 안에서 1000까지 쓴다
      zIndex: {
        'map-control': '1000', // 지도 위 버튼
        'map-rim': '1001', // 지도 테두리 빛(index.css)
        overlay: '1100', // 화면 전체를 덮는 창
      },
      keyframes: {
        'slide-in-right': {
          from: { transform: 'translateX(100%)' },
          to: { transform: 'translateX(0)' },
        },
        'slide-in-left': {
          from: { transform: 'translateX(-100%)' },
          to: { transform: 'translateX(0)' },
        },
        'hint-wave': {
          '0%, 35%, 100%': { transform: 'none' },
          '17%': { transform: 'translateY(-5px)' },
        },
      },
      animation: {
        'hint-wave': 'hint-wave 1.6s ease-in-out 10',
        'slide-in-right': 'slide-in-right 0.24s ease-out',
        'slide-in-left': 'slide-in-left 0.24s ease-out',
      },
    },
  },
  plugins: [],
};
