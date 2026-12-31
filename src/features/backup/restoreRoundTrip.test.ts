import { testDb } from '../../db/testDb';
import { DatabaseSync } from 'node:sqlite';
import { beforeEach, expect, it, vi } from 'vitest';
import type { NewPoint } from '../../db/points';
import type { BackupStay } from './backup';

// 앱을 지우고 다시 설치한 뒤 복원하는 과정을 폰과 같은 SQL로 확인한다. 기기 기능만 대체한다
const h = vi.hoisted(() => ({ file: '' }));

vi.mock('@capacitor/filesystem', () => ({
  Directory: { Cache: 'CACHE' },
  Encoding: { UTF8: 'utf8' },
  Filesystem: {
    writeFile: async ({ data }: { data: string }) => {
      h.file = data;
      return { uri: 'file:///backup.json' };
    },
    appendFile: async ({ data }: { data: string }) => {
      h.file += data;
    },
  },
}));
vi.mock('@capacitor/share', () => ({ Share: { share: async () => ({}) } }));

// 새로 설치한 앱: 빈 DB와 초기화된 코드
async function installApp() {
  const raw = new DatabaseSync(':memory:');
  testDb.raw = raw;
  vi.resetModules();
  const rows = (table: string, order: string) =>
    raw
      .prepare(`SELECT * FROM ${table} ORDER BY ${order}, source`)
      .all()
      .map(({ id: _, ...rest }) => rest);
  // 앱을 처음 열 때처럼 표를 만든다
  await (await import('../../db/client')).getDb();
  return {
    ...(await import('../../db/points')),
    ...(await import('../../db/stays')),
    ...(await import('./exportBackup')),
    ...(await import('../import/importTimeline')),
    all: () => ({ points: rows('points', 'ts'), stays: rows('stays', 'start_ts') }),
  };
}

const at = (min: number) => new Date(Date.UTC(2026, 6, 1) + min * 60_000).toISOString().replace('Z', '+09:00');

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} });
});

it('내보낸 파일을 새로 설치한 앱에 가져오면 위치·체류·장소 이름·삭제 표시가 모두 같다', async () => {
  // 한 번에 넣는 묶음(150건·140건)을 넘겨 묶음 경계도 확인한다
  const points = Array.from({ length: 400 }, (_, i): NewPoint => ({
    ts: at(i),
    lat: 37.123456789 + i / 1e6,
    lng: 127.987654321,
    accuracy_m: i % 7 ? 12.5 : null,
    source: i % 5 ? 'collector' : 'import',
  }));
  const stays = Array.from({ length: 300 }, (_, i): BackupStay => ({
    start_ts: at(i * 60),
    end_ts: at(i * 60 + 30),
    lat: 37.5,
    lng: 127.1,
    label: i % 3 ? `집 "앞" 카페 ☕ ${i}` : null,
    source: i % 4 ? 'collector' : 'import',
    deleted: i % 10 ? 0 : 1,
  }));

  const oldApp = await installApp();
  await oldApp.batchInsertPoints(points);
  await oldApp.batchInsertStays(stays);
  const before = oldApp.all();
  expect(before.points).toHaveLength(400);
  expect(before.stays).toHaveLength(300);
  expect(await oldApp.exportBackup()).toBe(true);

  const newApp = await installApp();
  expect(newApp.all()).toEqual({ points: [], stays: [] });
  const file = new File([h.file], 'backup.json');
  expect(await newApp.importTimeline(file, () => {})).toEqual({ pointCount: 400, stayCount: 300 });
  expect(newApp.all()).toEqual(before);

  // 같은 파일을 다시 골라도 늘어나지 않는다
  expect(await newApp.importTimeline(file, () => {})).toEqual({ pointCount: 0, stayCount: 0 });
  expect(newApp.all()).toEqual(before);
});

it('좌표를 한 번에 읽을 수 없을 만큼 많아도 모두 백업한다', async () => {
  const points = Array.from({ length: 25_000 }, (_, i): NewPoint => ({
    ts: at(i),
    lat: 37.5,
    lng: 127,
    accuracy_m: 10,
    source: 'collector',
  }));
  const app = await installApp();
  await app.batchInsertPoints(points);
  testDb.maxRows = 10_000;

  expect(await app.exportBackup()).toBe(true);
  expect(JSON.parse(h.file).points).toEqual(points);
});

it('기록이 하나도 없어도 읽을 수 있는 백업 파일을 만든다', async () => {
  const app = await installApp();
  expect(await app.exportBackup()).toBe(true);
  expect(JSON.parse(h.file)).toMatchObject({ app: 'location-tracker', schemaVersion: 1, points: [], stays: [] });
});
