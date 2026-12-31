// 첫 import여야 한다 — 앱의 DB 코드를 Node의 SQLite로 실행한다
import { testDb } from '../../db/testDb';
import { appendFileSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { expect, it, vi } from 'vitest';
import { exportBackup } from '../../features/backup/exportBackup';
import { loadData, measureQueries } from './measure';
import { repeat, summarize } from './summary';

// runMac.mjs가 개수와 단계를 정해 실행한다. 백업은 최대 메모리를 따로 보려고 다른 프로세스에서 잰다
const { BENCH_COUNT, BENCH_PHASE, BENCH_DIR } = process.env;
const count = Number(BENCH_COUNT);
const END_DATE = '2026-12-31';

const backupDir = mkdtempSync(join(tmpdir(), 'bench-backup-'));
vi.mock('@capacitor/filesystem', () => ({
  Directory: { Cache: 'CACHE' },
  Encoding: { UTF8: 'utf8' },
  Filesystem: {
    writeFile: async ({ path, data }: { path: string; data: string }) => {
      writeFileSync(join(backupDir, path), data);
      return { uri: join(backupDir, path) };
    },
    appendFile: async ({ path, data }: { path: string; data: string }) => appendFileSync(join(backupDir, path), data),
  },
}));
vi.mock('@capacitor/share', () => ({ Share: { share: async () => {} } }));
// Node에는 localStorage가 없다
vi.mock('../../lib/storage', () => ({ readText: () => null, writeText: () => {} }));

testDb.raw = new DatabaseSync(join(BENCH_DIR!, `${count}.db`));

const report = (result: object) => writeFileSync(join(BENCH_DIR!, `${BENCH_PHASE}-${count}.json`), JSON.stringify(result));

it.runIf(BENCH_PHASE === 'query')(`좌표 ${count}개: 저장, 조회, 판정, 통계`, async () => {
  const insertMs: number[] = [];
  for (let i = 0; i < 3; i++) insertMs.push(await loadData(count, END_DATE));
  const rows = testDb.raw.prepare('SELECT COUNT(*) AS n FROM points').get() as { n: number };
  expect(rows.n).toBe(count);
  testDb.raw.exec('VACUUM');
  report({
    insertPerSec: Math.round(count / (summarize(insertMs).medianMs / 1000)),
    dbBytes: statSync(join(BENCH_DIR!, `${count}.db`)).size,
    ...(await measureQueries(count, END_DATE)),
  });
});

it.runIf(BENCH_PHASE === 'backup')(`좌표 ${count}개: 백업`, async () => {
  // maxRSS는 이 프로세스가 지금까지 가장 많이 쓴 메모리다(KB). 첫 백업 전후의 값을 남긴다
  const maxRss = () => process.resourceUsage().maxRSS * 1024;
  const beforeBytes = maxRss();
  let peakBytes = 0;
  const backup = await repeat(3, async () => expect(await exportBackup()).toBe(true), async () => {
    peakBytes ||= maxRss();
  });
  rmSync(backupDir, { recursive: true });
  report({ backup, beforeBytes, peakBytes });
});
