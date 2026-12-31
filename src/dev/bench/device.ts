import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import type { QueryClient } from '@tanstack/react-query';
import { getDb } from '../../db/client';
import { exportBackup } from '../../features/backup/exportBackup';
import { importTimeline } from '../../features/import/importTimeline';
import { todayStr } from '../../lib/date';
import { TIMELINE } from '../../lib/queryKeys';
import { writeText } from '../../lib/storage';
import { loadData, measureQueries } from './measure';
import { repeat } from './summary';

// runDevice.mjs가 bench-command.json에 할 일을 적고 앱을 켠다. 결과는 bench-result.json에 적는다
interface Command {
  mode: 'query' | 'backup' | 'restore' | 'start';
  count: number;
}

const file = { directory: Directory.Data, encoding: Encoding.UTF8 };
const write = (result: object) =>
  Filesystem.writeFile({ ...file, path: 'bench-result.json', data: JSON.stringify(result) });

async function measure({ mode, count }: Command): Promise<object> {
  // 마지막 날이 오늘이어야 홈 화면에 기록이 보인다
  if (mode === 'query') {
    const insertMs = await loadData(count, todayStr());
    return { insertPerSec: Math.round(count / (insertMs / 1000)), ...(await measureQueries(count, todayStr())) };
  }
  if (mode === 'backup') return { backup: await repeat(3, () => exportBackup()) };
  return restore();
}

// 방금 만든 백업을 빈 DB에 가져온다. 앱의 파일 고르기처럼 화면(WebView)에서 파일을 읽는다
async function restore(): Promise<object> {
  const { uri } = await Filesystem.getUri({ directory: Directory.Cache, path: `location-tracker-backup-${todayStr()}.json` });
  const blob = await (await fetch(Capacitor.convertFileSrc(uri))).blob();
  await (await getDb()).execute('DELETE FROM points; DELETE FROM stays;');
  const startedAt = performance.now();
  const { pointCount } = await importTimeline(new File([blob], 'backup.json'), () => {});
  return { restoreMs: performance.now() - startedAt, restored: pointCount, fileBytes: blob.size };
}

export async function runBench(queryClient: QueryClient, render: () => void): Promise<void> {
  // 사용 중인 앱의 기록을 지우지 않도록, 측정용으로 따로 설치한 앱에서만 실행한다
  if (!(await App.getInfo()).id.endsWith('.bench')) return render();
  // 오래된 좌표를 지우는 정리가 돌면 데이터 개수가 달라진다
  writeText('cleanup.lastRunDay', todayStr());

  let command: Command;
  try {
    command = JSON.parse((await Filesystem.readFile({ ...file, path: 'bench-command.json' })).data as string);
  } catch {
    return render();
  }

  if (command.mode === 'start') {
    const stop = queryClient.getQueryCache().subscribe(() => {
      if (queryClient.getQueryState([TIMELINE, todayStr()])?.status !== 'success') return;
      stop();
      // 두 번째 프레임이면 첫 번째 프레임에서 그린 홈 화면이 보인 뒤다
      requestAnimationFrame(() => requestAnimationFrame(() => void write({ visibleAt: Date.now() })));
    });
    return render();
  }

  document.body.textContent = `측정 중: ${command.mode} ${command.count}개. 화면을 켜 두세요`;
  try {
    await write(await measure(command));
    document.body.textContent = '측정 끝';
  } catch (e) {
    await write({ error: String(e) });
  }
}
