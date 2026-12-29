import '../db/testDb';
import { afterEach, describe, expect, it } from 'vitest';
import { matchOffset, splitByDay } from './localTime';
import { toLocalIso } from './localIso';
import { computeStats } from '../features/stats/computeStats';
import { computeDayStats } from '../features/stats/computeDayStats';
import { buildDayHistory } from '../features/stats/dayHistory';
import { getDatesWithData, getLastCollectorStay, getStaysByDate, insertStay } from '../db/stays';
import { insertPoint } from '../db/points';
import { recomputeStays } from '../features/stays/recomputeStays';
import type { Stay } from '../db/stays';

const HOUR = 3_600_000;
const original = process.env.TZ;
const setPhoneZone = (tz: string) => {
  process.env.TZ = tz;
};
afterEach(() => {
  if (original === undefined) delete process.env.TZ;
  else process.env.TZ = original;
});

const hours = (start: string, end: string) =>
  splitByDay(start, end).map((p) => [p.date, p.ms / HOUR]);

const SEOUL = { lat: 37.5, lng: 127, label: '집' };
const LA = { lat: 34, lng: -118.2, label: '호텔' };
let id = 0;
const stay = (start_ts: string, end_ts: string, place: typeof SEOUL): Stay => ({
  id: ++id, start_ts, end_ts, ...place, source: 'collector', deleted: 0,
});

describe('splitByDay — 현지 자정으로 나누기', () => {
  it('폰이 어느 시간대에 있든 기록을 남긴 곳의 자정으로 나눈다', () => {
    for (const tz of ['Asia/Seoul', 'America/New_York', 'UTC']) {
      setPhoneZone(tz);
      expect(hours('2026-07-01T22:00:00.000+09:00', '2026-07-02T03:00:00.000+09:00')).toEqual([
        ['2026-07-01', 2],
        ['2026-07-02', 3],
      ]);
      expect(hours('2026-07-01T22:00:00.000-07:00', '2026-07-02T00:00:00.000-07:00')).toEqual([
        ['2026-07-01', 2],
      ]);
    }
  });

  it('서머타임이 시작한 날은 23시간, 끝난 날은 25시간이다', () => {
    setPhoneZone('America/New_York');
    expect(hours('2026-03-07T20:00:00.000-05:00', '2026-03-09T10:00:00.000-04:00')).toEqual([
      ['2026-03-07', 4],
      ['2026-03-08', 23],
      ['2026-03-09', 10],
    ]);
    expect(hours('2026-10-31T20:00:00.000-04:00', '2026-11-02T10:00:00.000-05:00')).toEqual([
      ['2026-10-31', 4],
      ['2026-11-01', 25],
      ['2026-11-02', 10],
    ]);
  });

  it('폰이 다른 시간대로 옮겨 간 뒤에도 서머타임 날의 합계는 실제 시간과 같다', () => {
    setPhoneZone('Asia/Seoul');
    const pieces = splitByDay('2026-03-07T20:00:00.000-05:00', '2026-03-08T10:00:00.000-04:00');
    expect(pieces.map((p) => p.ms / HOUR)).toEqual([4, 9]);
  });
});

describe('matchOffset', () => {
  it('늦게 바뀐 시간대는 기준에 맞추고 실제 시각은 그대로 둔다', () => {
    setPhoneZone('America/Los_Angeles');
    expect(matchOffset('2026-12-02T03:00:00.000+09:00', '2026-12-01T10:30:00.000-08:00')).toBe(
      '2026-12-01T10:00:00.000-08:00',
    );
  });

  it('서머타임으로 달라진 표기는 그대로 둔다', () => {
    setPhoneZone('America/New_York');
    const before = '2026-03-08T01:00:00.000-05:00';
    expect(matchOffset(before, '2026-03-08T05:00:00.000-04:00')).toBe(before);
  });
});

it('toLocalIso — 30분·45분 단위 시간대와 음수 시간대', () => {
  const t = Date.parse('2026-07-01T00:00:00Z');
  expect(toLocalIso(t, 330)).toBe('2026-07-01T05:30:00.000+05:30');
  expect(toLocalIso(t, -570)).toBe('2026-06-30T14:30:00.000-09:30');
  expect(toLocalIso(t, 0)).toBe('2026-07-01T00:00:00.000+00:00');
});

// 12월 1일 15시에 서울을 떠나 같은 날 9시(현지)에 도착한다. 글자 순서로는 도착이 출발보다 앞선다
describe('날짜변경선을 넘은 여행', () => {
  const stays = [
    stay('2026-11-30T20:00:00.000+09:00', '2026-12-01T15:00:00.000+09:00', SEOUL),
    stay('2026-12-01T09:00:00.000-08:00', '2026-12-02T08:00:00.000-08:00', LA),
  ];

  it('통계는 두 곳의 12월 1일을 모두 그날로 센다', () => {
    setPhoneZone('America/Los_Angeles');
    const { places } = computeStats(stays, '2026-12-01', '2026-12-02');
    expect(Object.fromEntries(places.map((p) => [p.key, p.durationMs / HOUR]))).toEqual({
      집: 15,
      호텔: 15,
    });
    const day = computeDayStats(buildDayHistory(stays), '2026-12-01', '2026-12-05')!;
    expect(day.spans.filter((s) => s.key).map((s) => [s.key, s.fromH, s.toH])).toEqual([
      ['집', 0, 15],
      ['호텔', 9, 24],
    ]);
  });

  it('목록과 달력도 현지 날짜를 쓰고, 마지막 체류는 실제 시각으로 찾는다', async () => {
    for (const { id: _, deleted: __, ...s } of stays) await insertStay(s);
    expect((await getStaysByDate('2026-12-01')).map((s) => s.label)).toEqual(['집', '호텔']);
    expect((await getStaysByDate('2026-12-02')).map((s) => s.label)).toEqual(['호텔']);
    expect((await getDatesWithData()).sort()).toEqual(['2026-11-30', '2026-12-01', '2026-12-02']);
    expect((await getLastCollectorStay())?.label).toBe('호텔');
  });

  it('도착한 뒤에 쌓인 좌표로 체류를 이어서 판정한다', async () => {
    setPhoneZone('America/Los_Angeles');
    const from = Date.parse('2026-12-02T09:00:00-08:00');
    // 처음 3분은 폰이 아직 서울 시간대를 쓴다
    for (let i = 0; i <= 30; i++) {
      await insertPoint({
        ts: toLocalIso(from + i * 60_000, i < 3 ? 540 : -480),
        lat: 35, lng: -118, accuracy_m: 10, source: 'collector',
      });
    }
    const { ongoing } = await recomputeStays();
    expect(ongoing?.startTs).toBe('2026-12-02T09:00:00.000-08:00');
    expect(ongoing?.endTs).toBe('2026-12-02T09:30:00.000-08:00');
  });
});
