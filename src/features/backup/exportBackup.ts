import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { getPointsAfterId } from '../../db/points';
import { getAllStaysForBackup } from '../../db/stays';
import { todayStr } from '../../lib/date';
import { readText, writeText } from '../../lib/storage';
import { buildBackup } from './backup';

const LAST_EXPORT_KEY = 'backup.lastExportAt';

export function getLastExportAt(): string | null {
  return readText(LAST_EXPORT_KEY);
}

// 좌표를 한 번에 읽고 쓰는 단위. 전부를 문자열 하나로 만들면 좌표 50만 개에서 앱이 종료된다(#132)
const PAGE = 10_000;

// 백업 JSON을 앞에서부터 조각내어 만든다. 이어 붙이면 Backup 하나가 된다
async function* backupJson(): AsyncGenerator<string> {
  const { points: _, ...head } = buildBackup([], await getAllStaysForBackup(), new Date().toISOString());
  yield `${JSON.stringify(head).slice(0, -1)},"points":[`;
  let lastId = 0;
  let separator = '';
  for (;;) {
    const page = await getPointsAfterId(lastId, PAGE);
    if (page.length === 0) break;
    yield separator + JSON.stringify(buildBackup(page, [], '').points).slice(1, -1);
    lastId = page[page.length - 1].id;
    separator = ',';
  }
  yield ']}';
}

// true = 내보내기 완료, false = 공유 시트에서 사용자가 취소(실패 아님)
export async function exportBackup(): Promise<boolean> {
  const fileName = `location-tracker-backup-${todayStr()}.json`;

  if (Capacitor.isNativePlatform()) {
    // 폰 안 저장은 분실 대비가 안 된다 — Cache에 쓴 뒤 공유 시트로 드라이브·메신저 등 밖으로 보낸다
    const file = { path: fileName, directory: Directory.Cache, encoding: Encoding.UTF8 };
    // 빈 파일부터 만든다 — 같은 날 만든 이전 백업이 남아 있으면 지워진다
    const { uri } = await Filesystem.writeFile({ ...file, data: '' });
    for await (const data of backupJson()) await Filesystem.appendFile({ ...file, data });
    try {
      await Share.share({ title: fileName, files: [uri] });
    } catch {
      return false;
    }
  } else {
    const parts: string[] = [];
    for await (const part of backupJson()) parts.push(part);
    const url = URL.createObjectURL(new Blob(parts, { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  }
  writeText(LAST_EXPORT_KEY, new Date().toISOString());
  return true;
}
