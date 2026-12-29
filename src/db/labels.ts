import { Capacitor } from '@capacitor/core';
import { getDb } from './client';
import type { Stay } from './stay';
import { getAllStays, getStaysByRange } from './stays';
import { webStays } from './webStays';
import { DEFAULT_STAY_PARAMS } from '../features/stays/stayParams';
import { nearestLabelIn } from '../features/stays/nearestLabel';
import { haversineM } from '../lib/geo';
import { addDaysStr } from '../lib/date';
import { compareTs } from '../lib/localTime';

// 체류에 붙인 장소 이름(라벨)의 조회·변경. 체류 자체의 조회·저장은 stays.ts에 있다
const isNative = Capacitor.isNativePlatform();

// F5 라벨 매칭 반경 — 체류판정과 같은 설정값을 공유한다
const labelRadiusM = DEFAULT_STAY_PARAMS.radiusM;

// 장소별 방문 달력용 — [fromDate, toDate) 안에서 이 라벨을 방문한 날(중복 없음).
// 자정 넘긴 체류는 걸친 날 모두 찍되(getDatesWithData와 동일) 요청한 달 밖 날은 뺀다
export async function getVisitDaysByLabel(
  label: string,
  fromDate: string,
  toDate: string, // 배타 — 다음 달 1일
): Promise<string[]> {
  const days = new Set<string>();
  for (const s of await getStaysByRange(fromDate, toDate)) {
    if (s.label !== label) continue;
    const last = s.end_ts.slice(0, 10);
    for (let d = s.start_ts.slice(0, 10); d <= last; d = addDaysStr(d, 1)) {
      if (d >= fromDate && d < toDate) days.add(d);
    }
  }
  return [...days];
}

// 장소 검색용 — 이 라벨의 방문 이력 전체(최근순)
export async function getStaysByLabel(label: string): Promise<Stay[]> {
  if (!isNative) {
    return webStays
      .filter((s) => !s.deleted && s.label === label)
      .sort((a, b) => compareTs(b.start_ts, a.start_ts));
  }
  const db = await getDb();
  const res = await db.query(
    'SELECT * FROM stays WHERE deleted = 0 AND label = ? ORDER BY julianday(start_ts) DESC',
    [label],
  );
  return (res.values ?? []) as Stay[];
}

// 라벨된(삭제 안 된) stay만 — 라벨 근접 조회의 스캔 대상을 좁힌다.
// 새 stay 확정마다 findNearestLabel이 불려 전체(19개월치)를 훑던 것을 라벨된 것만으로 줄인다
export async function getLabeledStays(): Promise<Stay[]> {
  if (!isNative) return webStays.filter((s) => !s.deleted && s.label !== null);
  const db = await getDb();
  const res = await db.query(
    'SELECT * FROM stays WHERE deleted = 0 AND label IS NOT NULL ORDER BY julianday(start_ts)',
  );
  return (res.values ?? []) as Stay[];
}

export async function updateStayLabel(id: number, label: string | null): Promise<void> {
  if (!isNative) {
    const target = webStays.find((s) => s.id === id);
    if (target) target.label = label;
    return;
  }
  const db = await getDb();
  await db.run('UPDATE stays SET label = ? WHERE id = ?', [label, id]);
}

// 반경 내 라벨된 stay 중 가장 가까운 것의 라벨 — 새 stay 확정 시 자동 상속용
export async function findNearestLabel(lat: number, lng: number): Promise<string | null> {
  return nearestLabelIn(await getLabeledStays(), lat, lng);
}

// 라벨별 대표 좌표(평균) — stay마다 중심점이 산포해 같은 장소가 지도에 여러 곳으로 찍히는 것을 표시 단계에서 스냅
export async function getLabelCoords(): Promise<Record<string, { lat: number; lng: number }>> {
  if (!isNative) {
    const acc: Record<string, { lat: number; lng: number; n: number }> = {};
    for (const s of webStays) {
      if (s.deleted || s.label === null) continue;
      const a = (acc[s.label] ??= { lat: 0, lng: 0, n: 0 });
      a.lat += s.lat;
      a.lng += s.lng;
      a.n++;
    }
    return Object.fromEntries(
      Object.entries(acc).map(([k, v]) => [k, { lat: v.lat / v.n, lng: v.lng / v.n }]),
    );
  }
  const db = await getDb();
  const res = await db.query(
    'SELECT label, AVG(lat) AS lat, AVG(lng) AS lng FROM stays WHERE deleted = 0 AND label IS NOT NULL GROUP BY label',
  );
  return Object.fromEntries(
    ((res.values ?? []) as { label: string; lat: number; lng: number }[]).map((r) => [
      r.label,
      { lat: r.lat, lng: r.lng },
    ]),
  );
}

export async function getNearbyLabels(lat: number, lng: number): Promise<string[]> {
  const labels = (await getLabeledStays())
    .filter((s) => haversineM(lat, lng, s.lat, s.lng) <= labelRadiusM)
    .map((s) => s.label!);
  return [...new Set(labels)];
}

// 입력 중 자동완성용 — 근처(getNearbyLabels)와 달리 좌표 무관 전체 라벨
export async function getAllLabels(): Promise<string[]> {
  if (!isNative) {
    return [...new Set(webStays.filter((s) => !s.deleted && s.label !== null).map((s) => s.label!))];
  }
  const db = await getDb();
  const res = await db.query(
    'SELECT DISTINCT label FROM stays WHERE deleted = 0 AND label IS NOT NULL ORDER BY label',
  );
  return ((res.values ?? []) as { label: string }[]).map((r) => r.label);
}

// 검색 화면 '최다 방문' 목록용
export async function getLabelVisitCounts(): Promise<{ label: string; visits: number }[]> {
  if (!isNative) {
    const counts = new Map<string, number>();
    for (const s of webStays) {
      if (!s.deleted && s.label !== null) counts.set(s.label, (counts.get(s.label) ?? 0) + 1);
    }
    return [...counts]
      .map(([label, visits]) => ({ label, visits }))
      .sort((a, b) => b.visits - a.visits || a.label.localeCompare(b.label));
  }
  const db = await getDb();
  const res = await db.query(
    'SELECT label, COUNT(*) AS visits FROM stays WHERE deleted = 0 AND label IS NOT NULL GROUP BY label ORDER BY visits DESC, label',
  );
  return (res.values ?? []) as { label: string; visits: number }[];
}

// 겹침 판정용 — 저장하려는 이름을 이미 다른 체류가 쓰고 있으면 합쳐진다고 알린다
export async function countStaysByLabel(label: string): Promise<number> {
  if (!isNative) return webStays.filter((s) => !s.deleted && s.label === label).length;
  const db = await getDb();
  const res = await db.query('SELECT COUNT(*) AS n FROM stays WHERE deleted = 0 AND label = ?', [
    label,
  ]);
  return (res.values?.[0]?.n ?? 0) as number;
}

// 이름 기준 통일 — 좌표와 무관하게 같은 이름을 쓰던 체류를 한꺼번에 바꾼다
export async function relabelByName(oldLabel: string, newLabel: string): Promise<void> {
  if (!isNative) {
    for (const s of webStays) if (!s.deleted && s.label === oldLabel) s.label = newLabel;
    return;
  }
  const db = await getDb();
  await db.run('UPDATE stays SET label = ? WHERE deleted = 0 AND label = ?', [newLabel, oldLabel]);
}

// label 바인드 1개 + id N개 ≤ 999(SQLite 변수 한도)라 넉넉히 500씩 끊는다
const RELABEL_CHUNK = 500;

export async function relabelNearbyUnlabeled(lat: number, lng: number, label: string): Promise<void> {
  const targets = (await getAllStays()).filter(
    (s) => s.label === null && haversineM(lat, lng, s.lat, s.lng) <= labelRadiusM,
  );
  if (!isNative) {
    for (const t of targets) await updateStayLabel(t.id, label);
    return;
  }
  if (targets.length === 0) return;
  const db = await getDb();
  // 대상 id를 모아 한 번의 UPDATE로 — 대상마다 브릿지를 왕복하면 19개월치일 때 1~2초 걸린다
  const ids = targets.map((t) => t.id);
  for (let i = 0; i < ids.length; i += RELABEL_CHUNK) {
    const chunk = ids.slice(i, i + RELABEL_CHUNK);
    const placeholders = chunk.map(() => '?').join(', ');
    await db.run(`UPDATE stays SET label = ? WHERE id IN (${placeholders})`, [label, ...chunk]);
  }
}
