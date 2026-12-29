import { DatabaseSync } from 'node:sqlite';
import { expect, it, vi } from 'vitest';

// 시간대를 고치기 전 버전의 DB를 새 버전으로 열었을 때를 폰과 같은 SQL로 확인한다(ADR-027)
const h = vi.hoisted(() => ({ db: null as unknown }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true } }));
vi.mock('@capacitor-community/sqlite', () => ({
  CapacitorSQLite: {},
  SQLiteConnection: class {
    createConnection = async () => h.db;
  },
}));

const point = (ts: string) => ({ ts, lat: 1, lng: 2, accuracy_m: null, source: 'collector' as const });
const stay = (start_ts: string, end_ts: string, label: string) => ({
  start_ts, end_ts, lat: 1, lng: 2, label, source: 'collector' as const,
});

it('예전 기록을 그대로 두고, 시간대가 섞여도 실제 시각으로 정렬하고 중복을 거른다', async () => {
  const raw = new DatabaseSync(':memory:');
  raw.exec(`
    CREATE TABLE points (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT NOT NULL, lat REAL NOT NULL,
      lng REAL NOT NULL, accuracy_m REAL, source TEXT NOT NULL);
    CREATE INDEX idx_points_ts ON points (ts);
    CREATE UNIQUE INDEX idx_points_ts_source ON points (ts, source);
    CREATE TABLE stays (id INTEGER PRIMARY KEY AUTOINCREMENT, start_ts TEXT NOT NULL, end_ts TEXT NOT NULL,
      lat REAL NOT NULL, lng REAL NOT NULL, label TEXT, source TEXT NOT NULL, deleted INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX idx_stays_start_ts ON stays (start_ts);
    CREATE UNIQUE INDEX idx_stays_start_source ON stays (start_ts, source);
    INSERT INTO points (ts, lat, lng, source) VALUES ('2026-12-01T15:00:00.123+09:00', 1, 2, 'collector');
    INSERT INTO stays (start_ts, end_ts, lat, lng, label, source) VALUES
      ('2026-12-01T10:00:00.000+09:00', '2026-12-01T15:00:00.000+09:00', 1, 2, '서울', 'collector');
  `);
  type Value = string | number | null;
  h.db = {
    open: async () => {},
    execute: async (sql: string) => raw.exec(sql),
    query: async (sql: string, v: Value[] = []) => ({ values: raw.prepare(sql).all(...v) }),
    run: async (sql: string, v: Value[] = []) => {
      const r = raw.prepare(sql).run(...v);
      return { changes: { changes: Number(r.changes), lastId: Number(r.lastInsertRowid) } };
    },
  };
  const points = await import('./points');
  const stays = await import('./stays');

  expect((await points.getAllPoints()).map((p) => p.ts)).toEqual(['2026-12-01T15:00:00.123+09:00']);

  // 같은 시각을 로스앤젤레스 표기로 다시 넣으면 거르고, 1밀리초 뒤는 넣는다
  expect(
    await points.batchInsertPoints([
      point('2026-11-30T22:00:00.123-08:00'),
      point('2026-11-30T22:00:00.124-08:00'),
      point('2026-12-01T09:00:00.000-08:00'),
    ]),
  ).toBe(2);
  expect(await stays.batchInsertStays([
    stay('2026-11-30T17:00:00.000-08:00', '2026-11-30T22:00:00.000-08:00', '중복'),
    stay('2026-12-01T09:00:00.000-08:00', '2026-12-01T14:00:00.000-08:00', 'LA'),
  ])).toBe(1);

  expect((await stays.getLastCollectorStay())?.label).toBe('LA');
  expect(await stays.getLastCollectorStayEnd()).toBe('2026-12-01T14:00:00.000-08:00');
  expect(await stays.getFirstCollectorStayStart()).toBe('2026-12-01T10:00:00.000+09:00');
  expect((await stays.getStaysByDate('2026-12-01')).map((s) => s.label)).toEqual(['서울', 'LA']);
  expect((await stays.getStaysByRange('2026-12-01', '2026-12-02')).map((s) => s.label)).toEqual(['서울', 'LA']);
  const after = await points.getCollectorPointsAfter('2026-12-01T15:00:00.123+09:00', 10);
  expect(after.map((p) => p.ts)).toEqual(['2026-11-30T22:00:00.124-08:00', '2026-12-01T09:00:00.000-08:00']);
  // 30초마다 실행되는 조회라 전체를 훑지 않고 인덱스를 써야 한다
  const plan = raw
    .prepare("EXPLAIN QUERY PLAN SELECT * FROM points WHERE source = 'collector' AND julianday(ts) > julianday(?) ORDER BY julianday(ts) LIMIT ?")
    .all('2026-12-01T00:00:00.000+09:00', 10);
  expect(JSON.stringify(plan)).toContain('idx_points_time_source');
  expect(JSON.stringify(plan)).not.toContain('TEMP B-TREE');
});
