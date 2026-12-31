import { DatabaseSync } from 'node:sqlite';
import { afterAll, expect, vi } from 'vitest';

// 테스트에서 폰과 같은 SQL을 실행한다. 테스트 파일의 첫 import로 둔다 —
// db 모듈이 먼저 읽히면 웹용 배열 코드로 돌아가므로, 끝날 때 DB를 열었는지 확인한다.
// raw는 앱이 DB를 열기 전에 옛 표를 만들거나, 앱을 새로 설치한 상태로 바꿀 때 쓴다
// 폰은 조회 결과를 문자열 하나로 만들어 넘기므로 행이 너무 많으면 메모리가 부족해진다(#132). maxRows로 흉내 낸다
export const testDb = { raw: new DatabaseSync(':memory:'), maxRows: Infinity };

type Value = string | number | null;
let opened = false;
// 폰에서는 화면만 새로 불러오면 안드로이드 쪽 연결이 남는다
let connected = false;

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => true },
  registerPlugin: () => ({}),
}));
vi.mock('@capacitor-community/sqlite', () => ({
  CapacitorSQLite: {},
  SQLiteConnection: class {
    checkConnectionsConsistency = async () => {
      connected = false;
      return { result: false };
    };
    createConnection = async () => {
      if (connected) throw new Error('Connection tracker already exists');
      connected = true;
      opened = true;
      const { raw } = testDb;
      const run = async (sql: string, values: Value[] = []) => {
        const r = raw.prepare(sql).run(...values);
        return { changes: { changes: Number(r.changes), lastId: Number(r.lastInsertRowid) } };
      };
      return {
        open: async () => {},
        execute: async (sql: string) => raw.exec(sql),
        query: async (sql: string, values: Value[] = []) => {
          const rows = raw.prepare(sql).all(...values);
          if (rows.length > testDb.maxRows) throw new Error('OutOfMemoryError');
          return { values: rows };
        },
        run,
        // 플러그인은 묶음 전체를 트랜잭션 하나로 실행하고, 중간에 실패하면 모두 되돌린다
        executeSet: async (set: { statement: string; values: Value[] }[]) => {
          raw.exec('BEGIN');
          try {
            let changes = 0;
            for (const s of set) changes += (await run(s.statement, s.values)).changes.changes;
            raw.exec('COMMIT');
            return { changes: { changes } };
          } catch (e) {
            raw.exec('ROLLBACK');
            throw e;
          }
        },
      };
    };
  },
}));

afterAll(() => {
  expect(opened, 'testDb를 첫 import로 두어야 한다').toBe(true);
});
