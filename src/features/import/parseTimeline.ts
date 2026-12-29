import type { NewPoint } from '../../db/points';
import type { NewStay } from '../../db/stays';
import { toLocalIso } from '../../lib/localIso';
import { offsetMinOf } from '../../lib/localTime';

interface Segment {
  startTime?: string;
  endTime?: string;
  startTimeTimezoneUtcOffsetMinutes?: number;
  endTimeTimezoneUtcOffsetMinutes?: number;
  visit?: { topCandidate?: { placeLocation?: { latLng?: string } } };
  timelinePath?: { point?: string; time?: string }[];
}

// 실측 스키마(PRD §6-1) 중 읽는 필드만 선언 — 나머지 키는 무시된다
interface TimelineFile {
  semanticSegments?: Segment[];
  rawSignals?: {
    position?: { LatLng?: string; accuracyMeters?: number; timestamp?: string };
  }[];
}

export interface ParsedTimeline {
  stays: NewStay[];
  points: NewPoint[];
}

// 형식은 타임라인이 맞지만 기록이 하나도 없는 파일 — 형식 오류와 안내가 달라야 해서 구분한다
export class EmptyTimelineError extends Error {
  constructor() {
    super('타임라인 파일에 위치 기록이 없음');
    this.name = 'EmptyTimelineError';
  }
}

// 타임라인이 꺼져 있거나 새 폰으로 기록을 옮기지 않으면 구글이 빈 목록만 담아 내보낸다 (이슈 #46).
// 항목이 있는데 못 읽은 경우는 구글이 형식을 바꾼 것일 수 있으므로 빈 파일로 보지 않는다
export function isEmptyTimeline(raw: unknown): boolean {
  const file = raw as TimelineFile | null;
  const lists = [file?.semanticSegments, file?.rawSignals].filter((l) => l !== undefined);
  return lists.length > 0 && lists.every((l) => Array.isArray(l) && l.length === 0);
}

// "37.4058816°, 126.6787599°" → [lat, lng]. 형식·범위가 벗어나면 null
export function parseLatLng(raw: string): [number, number] | null {
  const parts = raw.split(',').map((p) => p.replace('°', '').trim());
  // 빈 파트("37.40,")는 Number('')=0으로 통과해 (37.4, 0) 같은 바다 좌표가 유입되므로 먼저 막는다
  if (parts.length !== 2 || parts.some((p) => p === '')) return null;
  const [lat, lng] = parts.map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return [lat, lng];
}

// 시각 → 그때 있던 곳의 시간대(분). 방문·이동에는 구글이 그 장소의 시간대를 따로 적어 준다.
// 시각 글자에 붙은 시간대는 내보낸 폰의 것이라 여행 기록에서는 틀린다. 이동 경로의 점처럼 값이 없는
// 기록은 시각이 가장 가까운 방문·이동의 값을 쓴다. 하나도 없으면 undefined
function offsetFinder(segments: Segment[]): (ms: number) => number | undefined {
  const known = segments
    .flatMap((s) => [
      { ms: Date.parse(s.startTime ?? ''), offset: s.startTimeTimezoneUtcOffsetMinutes },
      { ms: Date.parse(s.endTime ?? ''), offset: s.endTimeTimezoneUtcOffsetMinutes },
    ])
    .filter((k) => !Number.isNaN(k.ms) && k.offset !== undefined)
    .sort((a, b) => a.ms - b.ms);
  return (ms) => {
    // ms 이후의 첫 위치를 이진 탐색으로 찾는다. 점이 수십만 개일 수 있다
    let lo = 0;
    let hi = known.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (known[mid].ms < ms) lo = mid + 1;
      else hi = mid;
    }
    const before = known[lo - 1];
    const after = known[lo];
    if (!before || !after) return (before ?? after)?.offset;
    return ms - before.ms <= after.ms - ms ? before.offset : after.offset;
  };
}

// PRD §6-2 매핑: visit→stay, timelinePath·rawSignals.position→point. 깨진 항목은 건너뛴다
export function parseTimeline(raw: unknown): ParsedTimeline {
  const file = raw as TimelineFile;
  const stays: NewStay[] = [];
  const points: NewPoint[] = [];
  const offsetAt = offsetFinder(file.semanticSegments ?? []);
  // 기록을 남긴 곳의 시계로 바꾼다. 파일에 시간대가 없으면 시각에 붙은 것을, 그것도 UTC(Z)면 폰의 것을 쓴다
  const toTs = (raw: string | undefined, offset?: number): string | null => {
    const ms = Date.parse(raw ?? '');
    if (Number.isNaN(ms)) return null;
    return toLocalIso(ms, offset ?? offsetAt(ms) ?? (raw!.endsWith('Z') ? undefined : offsetMinOf(raw!)));
  };

  for (const seg of file.semanticSegments ?? []) {
    if (seg.visit) {
      const latLng = seg.visit.topCandidate?.placeLocation?.latLng;
      const coords = latLng ? parseLatLng(latLng) : null;
      const start = toTs(seg.startTime, seg.startTimeTimezoneUtcOffsetMinutes);
      const end = toTs(seg.endTime, seg.endTimeTimezoneUtcOffsetMinutes);
      if (coords && start && end) {
        stays.push({
          start_ts: start,
          end_ts: end,
          lat: coords[0],
          lng: coords[1],
          label: null,
          source: 'import',
        });
      }
    }
    for (const p of seg.timelinePath ?? []) {
      const coords = p.point ? parseLatLng(p.point) : null;
      const ts = toTs(p.time);
      if (coords && ts) {
        points.push({ ts, lat: coords[0], lng: coords[1], accuracy_m: null, source: 'import' });
      }
    }
  }

  for (const sig of file.rawSignals ?? []) {
    const pos = sig.position;
    const coords = pos?.LatLng ? parseLatLng(pos.LatLng) : null;
    const ts = toTs(pos?.timestamp);
    if (coords && ts) {
      points.push({
        ts,
        lat: coords[0],
        lng: coords[1],
        accuracy_m: pos?.accuracyMeters ?? null,
        source: 'import',
      });
    }
  }

  return { stays, points };
}
