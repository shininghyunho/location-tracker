// npm run bench:server — 로컬 서버에만 보낸다. 배포된 서버에 보내면 실제 이슈가 만들어지고 다른 신고가 막힌다
import { spawn } from 'node:child_process';

const PORT = 8799;
const URL_ = `http://127.0.0.1:${PORT}/reports`;
const report = JSON.stringify({ category: 'other', message: '부하 확인', appVersion: 'bench', device: 'bench', errors: [] });

const server = spawn(
  'npx',
  ['--yes', 'wrangler@4', 'dev', 'src/dev/bench/fakeGithubServer.ts', '-c', 'server/wrangler.toml', '--port', String(PORT), '--var', 'GITHUB_TOKEN:fake'],
  { stdio: 'ignore', detached: true },
);

const send = async (ip) => {
  const start = performance.now();
  const res = await fetch(URL_, { method: 'POST', headers: { 'CF-Connecting-IP': ip }, body: report });
  await res.text();
  return { status: res.status, ms: performance.now() - start };
};

// 한 번에 count건을 보내고 상태 코드별 개수와 응답 시간을 출력한다
async function burst(name, count, ipOf) {
  const results = await Promise.all(Array.from({ length: count }, (_, i) => send(ipOf(i))));
  const statuses = {};
  for (const { status } of results) statuses[status] = (statuses[status] ?? 0) + 1;
  const ms = results.map((r) => r.ms).sort((a, b) => a - b);
  console.log(
    `${name}: ${count}건 → ${JSON.stringify(statuses)}, 응답 중앙값 ${ms[count >> 1].toFixed(0)}ms, 최대 ${ms.at(-1).toFixed(0)}ms`,
  );
}

try {
  // 서버가 뜰 때까지 기다린다. GET은 횟수에 들어가지 않는다
  for (let i = 0; ; i++) {
    try {
      await fetch(URL_);
      break;
    } catch (e) {
      if (i === 120) throw e;
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  await burst('한 IP (제한 1분 3건)', 30, () => '10.0.0.1');
  // 위에서 통과한 3건도 전체 제한에 들어간다
  await burst('서로 다른 IP (전체 1분 10건)', 30, (i) => `10.0.1.${i}`);
} finally {
  process.kill(-server.pid);
}
