import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { completeLicenses, LICENSES_FILE } from './vite.licenses.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), completeLicenses()],
  build: { license: { fileName: LICENSES_FILE } },
})
