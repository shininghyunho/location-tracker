/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // 앱 내 테마 3택(시스템/라이트/다크) — OS 미디어쿼리 대신 html.dark 클래스로 판정
  darkMode: 'selector',
  theme: {
    extend: {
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
