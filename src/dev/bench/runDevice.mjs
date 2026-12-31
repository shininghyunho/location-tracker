// npm run bench:device [좌표 개수 ...] — adb로 연결한 폰이나 에뮬레이터에서 잰다. 화면을 켜 두어야 한다.
// 패키지 이름이 다른 앱(…​.bench)을 설치해 재고, 끝나면 지운다. 사용 중인 앱은 건드리지 않는다
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const PKG = 'com.shininghyunho.locationtracker.bench';
const APK_DIR = 'android/app/build/outputs/apk/github/debug';
const START_RUNS = 20;
const counts = process.argv.slice(2).map(Number);
if (counts.length === 0) counts.push(100_000, 500_000);

const run = (command, args, options) => execFileSync(command, args, { stdio: 'inherit', ...options });
const adb = (args, input) => execFileSync('adb', args, { input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] }).trim();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const prop = (name) => adb(['shell', 'getprop', name]);
console.log(`${prop('ro.product.model')}, Android ${prop('ro.build.version.release')}, 앱 ${JSON.parse(readFileSync('package.json', 'utf8')).version}`);

const pids = (pattern) =>
  adb(['shell', 'ps', '-A', '-o', 'PID,NAME'])
    .split('\n')
    .filter((line) => pattern.test(line))
    .map((line) => line.trim().split(/\s+/)[0]);
const appPid = () => pids(new RegExp(`${PKG.replaceAll('.', '\\.')}$`))[0];
const pss = (pid) => Number(/TOTAL(?: PSS:)?\s+(\d+)/.exec(adb(['shell', 'dumpsys', 'meminfo', pid]))?.[1] ?? 0) * 1024;

// 앱을 켜고 결과 파일이 생길 때까지 기다린다
async function launch(mode, count, onWait) {
  adb(['shell', 'am', 'force-stop', PKG]);
  adb(['shell', `run-as ${PKG} sh -c 'mkdir -p files && rm -f files/bench-result.json && cat > files/bench-command.json'`], JSON.stringify({ mode, count }));
  const startedAt = Number(
    adb(['shell', `date +%s%3N; am start -n ${PKG}/com.choi.locationtracker.MainActivity > /dev/null`]),
  );
  for (;;) {
    await sleep(mode === 'start' ? 500 : 200);
    onWait?.();
    try {
      const result = JSON.parse(adb(['shell', `run-as ${PKG} cat files/bench-result.json`]));
      if (result.error) throw new Error(result.error);
      return { startedAt, ...result };
    } catch (e) {
      // 아직 파일이 없거나 쓰는 중이다
      if (e.message.startsWith('Error')) throw e;
      if (!appPid()) throw new Error('앱이 종료됨');
    }
  }
}

// 백업·복원 중 앱과 화면(WebView) 프로세스의 메모리를 계속 읽어 가장 큰 값을 남긴다
async function withMemory(mode, count, describe) {
  adb(['shell', 'am', 'force-stop', PKG]);
  const others = new Set(pids(/sandboxed_process/));
  let peakBytes = 0;
  try {
    const result = await launch(mode, count, () => {
      const mine = [appPid(), ...pids(/sandboxed_process/).filter((pid) => !others.has(pid))].filter(Boolean);
      peakBytes = Math.max(peakBytes, mine.reduce((sum, pid) => sum + pss(pid), 0));
    });
    return `${describe(result)}, 최대 메모리 ${mb(peakBytes)}`;
  } catch (e) {
    return `실패(${e.message}), 그때까지 최대 메모리 ${mb(peakBytes)}`;
  }
}

async function startup(count) {
  const times = [];
  for (let i = 0; i < START_RUNS; i++) {
    const { startedAt, visibleAt } = await launch('start', count);
    times.push(visibleAt - startedAt);
  }
  times.sort((a, b) => a - b);
  const medianMs = (times[(times.length - 1) >> 1] + times[times.length >> 1]) / 2;
  return ms({ medianMs, p95Ms: times[Math.ceil(times.length * 0.95) - 1], runs: times.length });
}

const ms = ({ medianMs, p95Ms, runs }) => `${medianMs.toFixed(1)} / ${p95Ms.toFixed(1)}ms (${runs}회)`;
const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(0)}MB`;

try {
  run('npx', ['vite', 'build', '--mode', 'bench']);
  run('npx', ['cap', 'sync', 'android']);
  run('./gradlew', ['assembleGithubDebug', '-Pbench'], { cwd: 'android' });
  const { applicationId, elements } = JSON.parse(readFileSync(`${APK_DIR}/output-metadata.json`, 'utf8'));
  if (applicationId !== PKG) throw new Error(`측정용 앱이 아니다: ${applicationId}`);
  adb(['install', '-r', `${APK_DIR}/${elements[0].outputFile}`]);
  adb(['shell', 'input', 'keyevent', 'KEYCODE_WAKEUP']);

  for (const count of counts) {
    console.log(`\n좌표 ${count.toLocaleString()}개 — 중앙값 / p95`);
    const q = await launch('query', count);
    console.log(`  하루치 좌표 조회     ${ms(q.pointsByDate)}`);
    console.log(`  체류 판정 이어서     ${ms(q.incremental)}`);
    console.log(`  체류 판정 처음부터   ${ms(q.full)}`);
    console.log(`  연 통계              ${ms(q.yearStats)}`);
    console.log(`  좌표 대량 저장       ${q.insertPerSec.toLocaleString()}개/초 (1회)`);
    console.log(`  백업 만들기          ${await withMemory('backup', count, (r) => ms(r.backup))}`);
    const restored = (r) => `${(r.restoreMs / 1000).toFixed(1)}초 (1회), 좌표 ${r.restored.toLocaleString()}개, 파일 ${mb(r.fileBytes)}`;
    console.log(`  백업 가져오기        ${await withMemory('restore', count, restored)}`);
    console.log(`  홈 화면이 보일 때까지 ${await startup(count)}`);
  }
} finally {
  try {
    adb(['uninstall', PKG]);
  } catch {
    // 설치 전에 실패했으면 지울 앱이 없다
  }
  // 측정용 화면 파일이 다음 APK에 들어가지 않게 일반 빌드로 되돌린다
  run('npm', ['run', 'build']);
  run('npx', ['cap', 'sync', 'android']);
}
