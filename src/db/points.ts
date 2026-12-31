import { Capacitor } from '@capacitor/core';
import { getDb } from './client';
import { compareTs } from '../lib/localTime';

export interface Point {
  id: number;
  ts: string;
  lat: number;
  lng: number;
  accuracy_m: number | null;
  source: 'collector' | 'import';
}

export type NewPoint = Omit<Point, 'id'>;

// 웹 브라우저(npm run dev)에서는 SQLite 플러그인이 없으므로 메모리 배열로 대체한다
const isNative = Capacitor.isNativePlatform();
const webPoints: Point[] = [];
// SQLite AUTOINCREMENT처럼 지운 id를 재사용하지 않는다
let webLastId = 0;

export async function insertPoint(p: NewPoint): Promise<void> {
  if (!isNative) {
    if (webPoints.some((w) => w.source === p.source && compareTs(w.ts, p.ts) === 0)) return;
    webPoints.push({ ...p, id: ++webLastId });
    return;
  }
  const db = await getDb();
  await db.run(
    'INSERT OR IGNORE INTO points (ts, lat, lng, accuracy_m, source) VALUES (?, ?, ?, ?, ?)',
    [p.ts, p.lat, p.lng, p.accuracy_m, p.source],
  );
}

// 체류지 판정(F2)의 증분 입력 — 마지막 확정 stay 이후의 collector points를 시간순으로 최대 limit개
export async function getCollectorPointsAfter(ts: string | null, limit: number): Promise<Point[]> {
  if (!isNative) {
    return webPoints
      .filter((p) => p.source === 'collector' && (ts === null || compareTs(p.ts, ts) > 0))
      .sort((a, b) => compareTs(a.ts, b.ts))
      .slice(0, limit);
  }
  const db = await getDb();
  const res = ts === null
    ? await db.query("SELECT * FROM points WHERE source = 'collector' ORDER BY julianday(ts) LIMIT ?", [limit])
    : await db.query("SELECT * FROM points WHERE source = 'collector' AND julianday(ts) > julianday(?) ORDER BY julianday(ts) LIMIT ?", [ts, limit]);
  return (res.values ?? []) as Point[];
}

// 오래된 체류 정리용 — [fromTs, toTs] 구간의 collector points(양 끝 포함, 시간순)
export async function getCollectorPointsBetween(fromTs: string, toTs: string): Promise<Point[]> {
  if (!isNative) {
    return webPoints
      .filter((p) => p.source === 'collector' && compareTs(p.ts, fromTs) >= 0 && compareTs(p.ts, toTs) <= 0)
      .sort((a, b) => compareTs(a.ts, b.ts));
  }
  const db = await getDb();
  const res = await db.query(
    "SELECT * FROM points WHERE source = 'collector' AND julianday(ts) >= julianday(?) AND julianday(ts) <= julianday(?) ORDER BY julianday(ts)",
    [fromTs, toTs],
  );
  return (res.values ?? []) as Point[];
}

// id 바인드 수를 SQLite 변수 한도(999) 이내로 끊는다
const DELETE_CHUNK = 500;

// 반환값은 실제로 지운 행 수
export async function deletePoints(ids: number[]): Promise<number> {
  if (!isNative) {
    const gone = new Set(ids);
    const left = webPoints.filter((p) => !gone.has(p.id));
    const removed = webPoints.length - left.length;
    webPoints.length = 0;
    for (const p of left) webPoints.push(p);
    return removed;
  }
  if (ids.length === 0) return 0;
  const db = await getDb();
  let removed = 0;
  for (let i = 0; i < ids.length; i += DELETE_CHUNK) {
    const chunk = ids.slice(i, i + DELETE_CHUNK);
    const placeholders = chunk.map(() => '?').join(', ');
    const res = await db.run(`DELETE FROM points WHERE id IN (${placeholders})`, chunk);
    removed += res.changes?.changes ?? 0;
  }
  return removed;
}

// 저장 용량 제한용 — beforeTs 이전 좌표를 오래된 것부터 최대 limit개 지운다. 반환값은 지운 행 수
export async function deleteOldestPoints(beforeTs: string, limit: number): Promise<number> {
  if (!isNative) {
    const oldest = (await getAllPoints()).filter((p) => compareTs(p.ts, beforeTs) < 0).slice(0, limit);
    return deletePoints(oldest.map((p) => p.id));
  }
  const db = await getDb();
  const res = await db.run(
    'DELETE FROM points WHERE id IN (SELECT id FROM points WHERE julianday(ts) < julianday(?) ORDER BY julianday(ts) LIMIT ?)',
    [beforeTs, limit],
  );
  return res.changes?.changes ?? 0;
}

// ts의 앞 10자리가 기록을 남긴 곳의 날짜다 (SQLite date()는 UTC로 바꾸므로 쓰지 않는다)
export async function getPointsByDate(date: string): Promise<Point[]> {
  if (!isNative) {
    return webPoints.filter((p) => p.ts.startsWith(date)).sort((a, b) => compareTs(a.ts, b.ts));
  }
  const db = await getDb();
  const res = await db.query('SELECT * FROM points WHERE substr(ts, 1, 10) = ? ORDER BY julianday(ts)', [date]);
  return (res.values ?? []) as Point[];
}

// 백업용 — id가 afterId보다 큰 좌표를 id순으로 최대 limit개. 전체를 한 번에 읽으면 폰의 메모리가 부족해진다
export async function getPointsAfterId(afterId: number, limit: number): Promise<Point[]> {
  if (!isNative) return webPoints.filter((p) => p.id > afterId).slice(0, limit);
  const db = await getDb();
  const res = await db.query('SELECT * FROM points WHERE id > ? ORDER BY id LIMIT ?', [afterId, limit]);
  return (res.values ?? []) as Point[];
}

export async function getAllPoints(): Promise<Point[]> {
  if (!isNative) return [...webPoints].sort((a, b) => compareTs(a.ts, b.ts));
  const db = await getDb();
  const res = await db.query('SELECT * FROM points ORDER BY julianday(ts)');
  return (res.values ?? []) as Point[];
}

// F6 배치 삽입 청크 — 행당 바인드 5개 × 150 = 750, SQLite 한도(999) 이내
const CHUNK = 150;
// 트랜잭션 하나로 확정하는 행 수
const TX_ROWS = 10_000;

// import 대량 삽입 — 건당 브릿지 호출은 수만 건에 수 분이 걸려 멀티로우로 묶는다.
// 반환값은 실제 삽입 행 수(OR IGNORE로 건너뛴 기존 행 제외)
export async function batchInsertPoints(
  points: NewPoint[],
  onChunk?: (n: number) => void,
): Promise<number> {
  let inserted = 0;
  if (!isNative) {
    for (const p of points) {
      if (!webPoints.some((w) => w.source === p.source && compareTs(w.ts, p.ts) === 0)) {
        webPoints.push({ ...p, id: ++webLastId });
        inserted++;
      }
    }
    onChunk?.(points.length);
    return inserted;
  }
  const db = await getDb();
  // 확정(commit)이 느려서 묶음마다 하지 않고 모은다. beginTransaction을 쓰면 그사이의 다른 저장이
  // 같은 트랜잭션에 섞이므로, 호출 한 번이 트랜잭션 하나인 executeSet을 쓴다
  for (let i = 0; i < points.length; i += TX_ROWS) {
    const rows = points.slice(i, i + TX_ROWS);
    const set = [];
    for (let j = 0; j < rows.length; j += CHUNK) {
      const chunk = rows.slice(j, j + CHUNK);
      const placeholders = chunk.map(() => '(?, ?, ?, ?, ?)').join(', ');
      set.push({
        statement: `INSERT OR IGNORE INTO points (ts, lat, lng, accuracy_m, source) VALUES ${placeholders}`,
        values: chunk.flatMap((p) => [p.ts, p.lat, p.lng, p.accuracy_m, p.source]),
      });
    }
    const res = await db.executeSet(set);
    inserted += res.changes?.changes ?? 0;
    onChunk?.(rows.length);
  }
  return inserted;
}

// F6 cutoff — 첫 collector point 이전만 백필한다
export async function getFirstCollectorPointTs(): Promise<string | null> {
  if (!isNative) {
    const ts = webPoints.filter((p) => p.source === 'collector').map((p) => p.ts);
    return ts.sort(compareTs)[0] ?? null;
  }
  const db = await getDb();
  const res = await db.query("SELECT ts AS first FROM points WHERE source = 'collector' ORDER BY julianday(ts) LIMIT 1");
  return (res.values?.[0]?.first ?? null) as string | null;
}

export async function countPoints(): Promise<number> {
  if (!isNative) return webPoints.length;
  const db = await getDb();
  const res = await db.query('SELECT COUNT(*) AS cnt FROM points');
  return (res.values?.[0]?.cnt ?? 0) as number;
}
