import { testDb } from './testDb';
import { expect, it, vi } from 'vitest';

// 앱을 껐다 켠 것처럼 코드를 초기화하고 DB를 다시 연다
async function openApp() {
  vi.resetModules();
  const exec = vi.spyOn(testDb.raw, 'exec');
  await (await import('./client')).getDb();
  const executed = exec.mock.calls.length;
  exec.mockRestore();
  return executed;
}
const all = (sql: string) => testDb.raw.prepare(sql).all().map((row) => Object.values(row)[0]);

it('예전 버전의 DB는 처음 열 때 한 번만 정리하고, 기록은 그대로 둔다', async () => {
  // v0.1.0-beta의 표. 중복을 글자로 검사해서, 같은 시각이라도 시간대 표기가 다르면 둘 다 들어갔다
  testDb.raw.exec(`
    CREATE TABLE points (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT NOT NULL, lat REAL NOT NULL,
      lng REAL NOT NULL, accuracy_m REAL, source TEXT NOT NULL);
    CREATE UNIQUE INDEX idx_points_ts_source ON points (ts, source);
    CREATE TABLE logs (id INTEGER PRIMARY KEY AUTOINCREMENT, message TEXT);
    CREATE TABLE stays (id INTEGER PRIMARY KEY AUTOINCREMENT, start_ts TEXT NOT NULL, end_ts TEXT NOT NULL,
      lat REAL NOT NULL, lng REAL NOT NULL, label TEXT, source TEXT NOT NULL, deleted INTEGER NOT NULL DEFAULT 0);
    CREATE UNIQUE INDEX idx_stays_start_source ON stays (start_ts, source);
    INSERT INTO points (ts, lat, lng, source) VALUES
      ('2026-07-18T09:00:00.000+09:00', 1, 2, 'collector'),
      ('2026-07-17T17:00:00.000-07:00', 1, 2, 'collector'),
      ('2026-07-18T09:00:00.000+09:00', 1, 2, 'import'),
      ('2026-07-18T09:01:00.000+09:00', 1, 2, 'collector');
    INSERT INTO stays (start_ts, end_ts, lat, lng, label, source, deleted) VALUES
      ('2026-07-18T09:00:00.000+09:00', '2026-07-18T10:00:00.000+09:00', 1, 2, '집', 'collector', 0),
      ('2026-07-17T17:00:00.000-07:00', '2026-07-17T18:00:00.000-07:00', 1, 2, NULL, 'collector', 0),
      ('2026-07-18T11:00:00.000+09:00', '2026-07-18T12:00:00.000+09:00', 1, 2, '지운 곳', 'collector', 1);
  `);

  expect(await openApp()).toBe(2);
  const check = () => {
    expect(all('PRAGMA user_version')).toEqual([2]);
    expect(all('SELECT id FROM points ORDER BY id')).toEqual([1, 3, 4]);
    expect(all('SELECT label FROM stays WHERE deleted = 0')).toEqual(['집']);
    expect(all('SELECT label FROM stays WHERE deleted = 1')).toEqual(['지운 곳']);
    expect(all("SELECT name FROM sqlite_master WHERE name = 'logs'")).toEqual([]);
  };
  check();

  expect(await openApp()).toBe(0);
  check();
});

it('버전 1인 DB는 날짜 인덱스만 추가하고, 하루 조회가 그 인덱스를 쓴다', async () => {
  testDb.raw.exec('DROP INDEX IF EXISTS idx_points_date; PRAGMA user_version = 1;');

  expect(await openApp()).toBe(1);
  expect(all('PRAGMA user_version')).toEqual([2]);
  expect(all('SELECT id FROM points ORDER BY id')).toEqual([1, 3, 4]);

  // 앱이 실제로 보낸 SQL의 실행 계획을 본다. SQL의 날짜 식이 인덱스와 달라지면 전체를 훑게 된다
  const prepare = vi.spyOn(testDb.raw, 'prepare');
  const points = await (await import('./points')).getPointsByDate('2026-07-18');
  const sql = prepare.mock.calls.at(-1)![0];
  prepare.mockRestore();
  expect(points.map((p) => p.id)).toEqual([1, 3, 4]);
  const plan = testDb.raw.prepare(`EXPLAIN QUERY PLAN ${sql}`).all('2026-07-18');
  expect(JSON.stringify(plan)).toContain('SEARCH points USING INDEX idx_points_date');

  expect(await openApp()).toBe(0);
});
