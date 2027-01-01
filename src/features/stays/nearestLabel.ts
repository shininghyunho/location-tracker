import { getLabeledStays, updateStayLabels } from '../../db/labels';
import { getAllStays } from '../../db/stays';
import type { Stay } from '../../db/stays';
import { haversineM } from '../../lib/geo';
import { DEFAULT_STAY_PARAMS } from './stayParams';

// F5 라벨 자동 상속의 매칭 규칙 단일 지점 — 반경·동률 규칙을 바꿀 땐 여기만 고친다.
// 반경은 체류판정과 같은 설정값을 공유하고, 동률이면 먼저 온 stay가 이긴다.
export function nearestLabelIn(labeled: Stay[], lat: number, lng: number): string | null {
  let best: { label: string; dist: number } | null = null;
  for (const s of labeled) {
    const dist = haversineM(lat, lng, s.lat, s.lng);
    if (dist <= DEFAULT_STAY_PARAMS.radiusM && (!best || dist < best.dist)) {
      best = { label: s.label!, dist };
    }
  }
  return best?.label ?? null;
}

// 새 stay 확정 시 자동 상속용
export async function findNearestLabel(lat: number, lng: number): Promise<string | null> {
  return nearestLabelIn(await getLabeledStays(), lat, lng);
}

const isNearby = (s: Stay, lat: number, lng: number) =>
  haversineM(lat, lng, s.lat, s.lng) <= DEFAULT_STAY_PARAMS.radiusM;

export async function getNearbyLabels(lat: number, lng: number): Promise<string[]> {
  const labels = (await getLabeledStays())
    .filter((s) => isNearby(s, lat, lng))
    .map((s) => s.label!);
  return [...new Set(labels)];
}

const getNearbyUnlabeled = async (lat: number, lng: number) =>
  (await getAllStays()).filter((s) => s.label === null && isNearby(s, lat, lng));

export async function countNearbyUnlabeled(lat: number, lng: number): Promise<number> {
  return (await getNearbyUnlabeled(lat, lng)).length;
}

export async function relabelNearbyUnlabeled(lat: number, lng: number, label: string): Promise<void> {
  const targets = await getNearbyUnlabeled(lat, lng);
  await updateStayLabels(targets.map((s) => s.id), label);
}
