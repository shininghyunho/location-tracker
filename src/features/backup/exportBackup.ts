import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { getAllPoints } from '../../db/points';
import { getAllStaysForBackup } from '../../db/stays';
import { todayStr } from '../../lib/date';
import { buildBackup } from './backup';

const LAST_EXPORT_KEY = 'backup.lastExportAt';
const LAST_POINT_ID_KEY = 'backup.lastPointId';

export function getLastExportAt(): string | null {
  return localStorage.getItem(LAST_EXPORT_KEY);
}

// 마지막 백업에 담긴 가장 큰 좌표 id — 오래된 기록 정리가 백업된 좌표만 지우도록 막는 기준.
// null이면 이 기준을 남긴 백업이 아직 없다
export function getBackedUpPointId(): number | null {
  const v = localStorage.getItem(LAST_POINT_ID_KEY);
  return v === null ? null : Number(v);
}

// true = 내보내기 완료, false = 공유 시트에서 사용자가 취소(실패 아님)
export async function exportBackup(): Promise<boolean> {
  const points = await getAllPoints();
  const backup = buildBackup(
    points,
    await getAllStaysForBackup(),
    new Date().toISOString(),
  );
  const json = JSON.stringify(backup);
  const fileName = `location-tracker-backup-${todayStr()}.json`;

  if (Capacitor.isNativePlatform()) {
    // 폰 안 저장은 분실 대비가 안 된다 — Cache에 쓴 뒤 공유 시트로 드라이브·메신저 등 밖으로 보낸다
    const { uri } = await Filesystem.writeFile({
      path: fileName,
      data: json,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    try {
      await Share.share({ title: fileName, files: [uri] });
    } catch {
      return false;
    }
  } else {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  }
  localStorage.setItem(LAST_EXPORT_KEY, new Date().toISOString());
  localStorage.setItem(LAST_POINT_ID_KEY, String(points.reduce((m, p) => Math.max(m, p.id), 0)));
  return true;
}
