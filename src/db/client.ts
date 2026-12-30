import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection, SQLiteDBConnection } from '@capacitor-community/sqlite';

const DB_NAME = 'tracker';

// 표를 만들고 예전 버전의 DB를 정리한다. 중복을 찾는 DELETE가 전체를 훑으므로 한 번만 실행하고,
// 끝나면 DB 파일의 user_version에 1을 적는다(적기 전에는 0). 플러그인이 전체를 트랜잭션 하나로 실행해서
// 중간에 실패하면 버전도 0으로 남고, 다음에 열 때 처음부터 다시 한다.
// 이미 1인 폰에서는 실행되지 않으므로, 표를 바꿀 때는 여기를 고치지 말고 다음 버전으로 올리는 SQL을 따로 추가한다
const SCHEMA_V1 = `
CREATE TABLE IF NOT EXISTS points (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  accuracy_m REAL,
  source TEXT NOT NULL CHECK (source IN ('collector', 'import'))
);

-- ts에는 기록을 남긴 곳의 시간대가 붙어 있다(ADR-027). 글자가 달라도 같은 시각일 수 있어서
-- 순서 비교와 중복 검사는 실제 시각인 julianday(ts)로 한다. 글자로 비교하던 예전 인덱스는 지운다.
DROP INDEX IF EXISTS idx_points_ts;
DROP INDEX IF EXISTS idx_points_ts_source;

-- 수집 엔진이 같은 GPS 픽스를 레코드 2개로 줄 때가 있어 (시각, source)를 유일하게 유지한다.
-- 유니크 인덱스 생성 전에 기존 중복부터 정리해야 해서 DELETE가 먼저다.
DELETE FROM points WHERE id NOT IN (SELECT MIN(id) FROM points GROUP BY julianday(ts), source);
CREATE UNIQUE INDEX IF NOT EXISTS idx_points_time_source ON points (julianday(ts), source);

-- 로그 화면·export 제거로 읽는 곳이 없어졌다. 기존 설치에 쌓인 로그도 여기서 비운다.
DROP TABLE IF EXISTS logs;

CREATE TABLE IF NOT EXISTS stays (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  start_ts TEXT NOT NULL,
  end_ts TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  label TEXT,
  source TEXT NOT NULL CHECK (source IN ('collector', 'import')),
  deleted INTEGER NOT NULL DEFAULT 0
);
DROP INDEX IF EXISTS idx_stays_start_ts;
DROP INDEX IF EXISTS idx_stays_start_source;

-- 재-import 멱등성(F6): 같은 시각·같은 source의 stay는 하나만. 인덱스 생성 전에 기존 중복부터 정리한다.
DELETE FROM stays WHERE id NOT IN (SELECT MIN(id) FROM stays GROUP BY julianday(start_ts), source);
CREATE UNIQUE INDEX IF NOT EXISTS idx_stays_time_source ON stays (julianday(start_ts), source);

PRAGMA user_version = 1;
`;

// 하루치 좌표를 찾을 때 전체를 훑지 않게 한다(ADR-034). getPointsByDate의 조건과 식이 같아야 쓰인다
const SCHEMA_V2 = `
CREATE INDEX IF NOT EXISTS idx_points_date ON points (substr(ts, 1, 10));

PRAGMA user_version = 2;
`;

const sqlite = new SQLiteConnection(CapacitorSQLite);
let dbPromise: Promise<SQLiteDBConnection> | null = null;

export function getDb(): Promise<SQLiteDBConnection> {
  dbPromise ??= (async () => {
    // 앱을 끄지 않고 화면만 새로 불러오면(오류 화면의 '다시 시작') 안드로이드 쪽 연결이 남아
    // createConnection이 실패한다. 이쪽에는 연결이 없으므로 남은 연결을 모두 닫는다
    await sqlite.checkConnectionsConsistency();
    const db = await sqlite.createConnection(DB_NAME, false, 'no-encryption', 1, false);
    await db.open();
    const res = await db.query('SELECT user_version FROM pragma_user_version');
    const version = res.values![0].user_version as number;
    if (version < 1) await db.execute(SCHEMA_V1);
    if (version < 2) await db.execute(SCHEMA_V2);
    return db;
  })();
  return dbPromise;
}

// 실제로 데이터가 차지하는 크기 — 파일 크기에는 지운 뒤 남은 빈 공간(freelist)이 섞여 있어 뺀다
export async function getUsedBytes(): Promise<number> {
  if (!Capacitor.isNativePlatform()) return 0;
  const db = await getDb();
  const res = await db.query(
    `SELECT (page_count - freelist_count) * page_size AS used
     FROM pragma_page_count, pragma_freelist_count, pragma_page_size`,
  );
  return res.values![0].used as number;
}

// 행을 지워도 파일 크기는 그대로라, 파일을 새로 써서 빈 공간을 없앤다.
// VACUUM은 트랜잭션 안에서 실행할 수 없어 플러그인의 자동 트랜잭션을 끈다(두 번째 인자)
export async function compactDb(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const db = await getDb();
  await db.execute('VACUUM', false);
}
