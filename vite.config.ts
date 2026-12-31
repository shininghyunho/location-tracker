import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { completeLicenses, LICENSES_FILE } from './vite.licenses.ts'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  // 폰 성능 측정용 빌드에서만 공유 화면을 띄우지 않는다
  resolve: { alias: mode === 'bench' ? [{ find: '@capacitor/share', replacement: '/src/dev/bench/noShare.ts' }] : [] },
  plugins: [react(), completeLicenses()],
  build: { license: { fileName: LICENSES_FILE } },
}))
