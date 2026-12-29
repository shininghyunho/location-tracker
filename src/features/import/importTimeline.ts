import { batchInsertPoints, getFirstCollectorPointTs } from '../../db/points';
import { batchInsertStays, getAllStays, getFirstCollectorStayStart } from '../../db/stays';
import type { NewStay } from '../../db/stays';
import { DEFAULT_STAY_PARAMS } from '../stays/stayParams';
import { nearestLabelIn } from '../stays/nearestLabel';
import { compareTs } from '../../lib/localTime';
import { haversineM } from '../../lib/geo';
import { EmptyTimelineError, isEmptyTimeline, parseTimeline } from './parseTimeline';
import { parseBackup } from '../backup/backup';
import type { Backup } from '../backup/backup';

export interface ImportProgress {
  done: number;
  total: number;
}

// 개수는 실제 추가된 행 수 — 재-import면 0이 된다
export interface ImportResult {
  pointCount: number;
  stayCount: number;
}

// 구글이 같은 장소의 연속 체류를 visit 여러 개로 쪼개 줄 때가 있어 하나로 합친다.
// 사이에 이동 세그먼트가 있으면 시간이 붙어 있지 않아 병합되지 않는다 (나갔다 온 건 별개 체류 유지)
const MERGE_MAX_GAP_MS = 60_000;

export function mergeContiguousStays(stays: NewStay[]): NewStay[] {
  const sorted = [...stays].sort((a, b) => compareTs(a.start_ts, b.start_ts));
  const merged: NewStay[] = [];
  for (const s of sorted) {
    const prev = merged.at(-1);
    if (
      prev &&
      Date.parse(s.start_ts) - Date.parse(prev.end_ts) <= MERGE_MAX_GAP_MS &&
      haversineM(prev.lat, prev.lng, s.lat, s.lng) <= DEFAULT_STAY_PARAMS.radiusM
    ) {
      if (compareTs(s.end_ts, prev.end_ts) > 0) prev.end_ts = s.end_ts;
      continue;
    }
    merged.push({ ...s });
  }
  return merged;
}

// 백업 복원은 원본 그대로 되살리는 게 목적 — cutoff·병합·라벨 상속 없이 통째로 넣는다.
// 이미 있는 행은 유니크 인덱스(ts·start_ts, source)의 OR IGNORE로 걸러진다
async function restoreBackup(
  backup: Backup,
  onProgress: (p: ImportProgress) => void,
): Promise<ImportResult> {
  const total = backup.points.length + backup.stays.length;
  let done = 0;
  const onChunk = (n: number) => {
    done += n;
    onProgress({ done, total });
  };
  const pointCount = await batchInsertPoints(backup.points, onChunk);
  const stayCount = await batchInsertStays(backup.stays, onChunk);
  return { pointCount, stayCount };
}

// 수집을 시작한 시각. 저장 용량 제한이 오래된 좌표를 지우면 첫 좌표가 뒤로 밀리므로 지우지 않는 체류도 함께 본다 —
// 좌표만 보면 이미 수집한 기간에 구글 체류가 겹쳐 들어온다
export async function getImportCutoff(): Promise<string | null> {
  const firsts = [await getFirstCollectorPointTs(), await getFirstCollectorStayStart()];
  return firsts.filter((ts) => ts !== null).sort(compareTs)[0] ?? null;
}

export async function importTimeline(
  file: File,
  onProgress: (p: ImportProgress) => void,
): Promise<ImportResult> {
  const json = JSON.parse(await file.text());
  const backup = parseBackup(json);
  if (backup) return restoreBackup(backup, onProgress);

  if (isEmptyTimeline(json)) throw new EmptyTimelineError();
  const parsed = parseTimeline(json);
  if (parsed.stays.length + parsed.points.length === 0) {
    throw new Error('timeline.json 형식이 아니거나 읽을 항목이 없음');
  }

  // 설치 이전만 백필 — 설치 순간에 걸친 stay는 collector stay와 겹쳐 보이므로 통째로 버린다
  const cutoff = await getImportCutoff();
  const points = cutoff ? parsed.points.filter((p) => compareTs(p.ts, cutoff) < 0) : parsed.points;
  const mergedStays = mergeContiguousStays(parsed.stays);
  const stays = cutoff ? mergedStays.filter((s) => compareTs(s.end_ts, cutoff) <= 0) : mergedStays;

  // stay마다 findNearestLabel(매번 전체 DB 조회)을 부르면 수천 번 반복되므로
  // 라벨 있는 stay를 한 번만 로드해 메모리에서 최근접을 찾는다
  const labeled = (await getAllStays()).filter((s) => s.label !== null);
  for (const s of stays) s.label = nearestLabelIn(labeled, s.lat, s.lng);

  const total = points.length + stays.length;
  let done = 0;
  const onChunk = (n: number) => {
    done += n;
    onProgress({ done, total });
  };
  const pointCount = await batchInsertPoints(points, onChunk);
  const stayCount = await batchInsertStays(stays, onChunk);
  return { pointCount, stayCount };
}
