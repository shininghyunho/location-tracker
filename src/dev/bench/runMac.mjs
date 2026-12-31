// npm run bench [좌표 개수 ...]
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { cpus, release, tmpdir, totalmem } from 'node:os';
import { join } from 'node:path';

const counts = process.argv.slice(2).map(Number);
if (counts.length === 0) counts.push(100_000, 500_000, 1_500_000);

const dir = mkdtempSync(join(tmpdir(), 'bench-'));
const ms = ({ medianMs, p95Ms, runs }) => `${medianMs.toFixed(1)} / ${p95Ms.toFixed(1)}ms (${runs}회)`;
const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(0)}MB`;

console.log(`${cpus()[0].model}, 메모리 ${mb(totalmem())}, Darwin ${release()}, Node ${process.version}`);
try {
  for (const count of counts) {
    const run = (phase) => {
      execFileSync(
        'npx',
        ['vitest', 'run', '--config', 'src/dev/bench/vitest.config.ts'],
        { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, BENCH_COUNT: String(count), BENCH_PHASE: phase, BENCH_DIR: dir } },
      );
      return JSON.parse(readFileSync(join(dir, `${phase}-${count}.json`), 'utf8'));
    };
    const q = run('query');
    const b = run('backup');
    console.log(`\n좌표 ${count.toLocaleString()}개 (DB ${mb(q.dbBytes)}) — 중앙값 / p95`);
    console.log(`  하루치 좌표 조회     ${ms(q.pointsByDate)}`);
    console.log(`  체류 판정 이어서     ${ms(q.incremental)}`);
    console.log(`  체류 판정 처음부터   ${ms(q.full)}`);
    console.log(`  연 통계              ${ms(q.yearStats)}`);
    console.log(`  좌표 대량 저장       ${q.insertPerSec.toLocaleString()}개/초 (3회 중앙값)`);
    console.log(`  백업 만들기          ${ms(b.backup)}, 프로세스 메모리 ${mb(b.beforeBytes)} → 최대 ${mb(b.peakBytes)}`);
  }
} finally {
  rmSync(dir, { recursive: true });
}
