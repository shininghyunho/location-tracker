import { defineConfig } from 'vitest/config';

// npm test에 섞이지 않게 측정 파일은 이름을 .perf.ts로 하고 여기서만 실행한다
export default defineConfig({
  test: { include: ['src/dev/bench/*.perf.ts'], testTimeout: 30 * 60_000 },
});
