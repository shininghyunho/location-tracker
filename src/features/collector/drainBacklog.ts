import { registerPlugin } from '@capacitor/core';
import { batchInsertPoints } from '../../db/points';
import { toLocalIso } from '../../lib/localIso';

interface BacklogRecord {
  id: number;
  timestamp: string | number;
  offsetMin?: number; // 기록할 때 폰의 시간대. 이전 버전이 남긴 기록에는 없다
  lat: number;
  lng: number;
  accuracy?: number;
}

// legacy = v0.14.1까지 쓰던 위치 SDK가 폰에 남긴 기록
export type BacklogSource = 'collector' | 'legacy';

export interface LocationBacklogPlugin {
  read(options: { source: BacklogSource; afterId: number; limit: number }): Promise<{ records: BacklogRecord[]; lastId: number }>;
  remove(options: { source: BacklogSource; ids: number[] }): Promise<void>;
}

const LocationBacklog = registerPlugin<LocationBacklogPlugin>('LocationBacklog');

const BATCH = 900;
// 갱신마다 체류 재판정이 돌아서, 큰 백로그에서는 묶음마다 하지 않고 띄엄띄엄 알린다
const NOTIFY_EVERY = 20;

// 네이티브에 쌓인 백로그를 묶음 단위로 앱 DB에 옮긴다. 저장이 끝난 묶음만 지우므로 도중에 앱이 죽어도
// 다음 실행이 이어서 처리하고, 이미 저장된 점은 (ts, source) 유니크 인덱스가 걸러낸다.
export async function drainBacklog(
  source: BacklogSource,
  onSaved: () => void,
  backlog: LocationBacklogPlugin = LocationBacklog,
): Promise<number> {
  let afterId = 0;
  let moved = 0;
  for (let batch = 1; ; batch++) {
    const { records, lastId } = await backlog.read({ source, afterId, limit: BATCH });
    if (lastId === afterId) break;
    afterId = lastId;
    if (records.length === 0) continue;
    await batchInsertPoints(
      records.map((r) => ({
        ts: toLocalIso(
          typeof r.timestamp === 'number' ? r.timestamp : Date.parse(r.timestamp),
          r.offsetMin,
        ),
        lat: r.lat,
        lng: r.lng,
        accuracy_m: r.accuracy ?? null,
        source: 'collector' as const,
      })),
    );
    await backlog.remove({ source, ids: records.map((r) => r.id) });
    moved += records.length;
    if (batch % NOTIFY_EVERY === 0) onSaved();
  }
  if (moved > 0) onSaved();
  return moved;
}
