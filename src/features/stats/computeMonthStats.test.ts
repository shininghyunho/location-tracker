import { describe, expect, it } from 'vitest';
import type { Stay } from '../../db/stays';
import { addDaysStr } from '../../lib/date';
import { buildDayHistory } from './computeDayStats';
import { computeMonthStats } from './computeMonthStats';

const HOME = { lat: 37.4048, lng: 126.6789 };
const HOME2 = { lat: 37.5, lng: 126.9 }; // HOME에서 약 22km
const GYM = { lat: 37.41, lng: 126.6789 };
const NEW = { lat: 37.6, lng: 127.1 };
const NOV = '2026-11-01';
const TODAY = '2026-12-27';

let seq = 0;
function stay(date: string, from: string, to: string, label: string | null, at = HOME): Stay {
  const ts = (t: string) => `${date}T${t}:00.000+09:00`;
  return { id: ++seq, start_ts: ts(from), end_ts: ts(to), ...at, label, source: 'collector', deleted: 0 };
}

// from부터 n일 동안 매일 0~10시를 label에서 보낸다
const nights = (from: string, n: number, label = '집', at = HOME) =>
  Array.from({ length: n }, (_, i) => stay(addDaysStr(from, i), '00:00', '10:00', label, at));
const gym = (day: number) =>
  stay(`2026-11-${String(day).padStart(2, '0')}`, '11:00', '12:00', '헬스장', GYM);

const run = (stays: Stay[], month = NOV, today = TODAY) =>
  computeMonthStats(
    buildDayHistory([...stays].sort((a, b) => (a.start_ts < b.start_ts ? -1 : 1))),
    month,
    today,
  );

describe('computeMonthStats — 잔 곳', () => {
  it('새벽 4시에 머문 곳을 세고, 기록이 없는 날은 null로 둔다', () => {
    const r = run([...nights(NOV, 20), stay('2026-11-25', '05:00', '09:00', '집')]);
    expect(r?.sleeps).toEqual([{ key: '집', nights: 20 }]);
    expect(r?.days[24]).toMatchObject({ recorded: true, sleep: null });
    expect(r?.days[25]).toMatchObject({ recorded: false, sleep: null });
  });

  it('자정을 넘긴 체류는 다음 날 잔 곳이 된다', () => {
    const s = { ...stay('2026-11-03', '22:00', '23:00', '집'), end_ts: '2026-11-04T08:00:00.000+09:00' };
    const r = run([s]);
    expect(r?.days[2].sleep).toBeNull();
    expect(r?.days[3].sleep).toBe('집');
  });

  it('기록이 없는 달은 null', () => {
    expect(run(nights('2026-10-01', 31))).toBeNull();
  });
});

describe('computeMonthStats — 유형', () => {
  it('지난달과 가장 많이 잔 곳이 다르면 지내는 곳이 바뀐 달', () => {
    const r = run([...nights('2026-10-01', 31), ...nights(NOV, 30, '새집', HOME2)]);
    expect(r?.type).toBe('지내는 곳이 바뀐 달');
    expect(r?.summary[0].map((p) => p.text).join('')).toBe(
      '가장 많이 잔 곳이 집에서 새집으로 바뀌었습니다.',
    );
  });

  it('기록된 날이 80%보다 적으면 유형과 방문 간격을 말하지 않는다', () => {
    const visits = [2, 4, 6, 8].map(gym);
    expect(run([...nights(NOV, 23), ...visits])).toMatchObject({
      type: '기록이 부족한 달',
      regulars: null,
    });
    expect(run([...nights(NOV, 24), ...visits])?.regulars).toHaveLength(1);
  });

  it('이번 달이 열흘이 안 됐으면 기록 부족이 아니라 진행 중이라고 한다', () => {
    expect(run(nights('2026-12-01', 5), '2026-12-01', '2026-12-05')?.type).toBe('아직 진행 중인 달');
  });
});

describe('computeMonthStats — 반복', () => {
  it('간 날 사이의 평균과 가장 긴 간격을 구하고 지난달과 견준다', () => {
    const oct = [1, 4, 7, 10].map((d) =>
      stay(`2026-10-${String(d).padStart(2, '0')}`, '11:00', '12:00', '헬스장', GYM),
    );
    const r = run([...nights('2026-10-01', 61), ...oct, ...[1, 2, 3, 13].map(gym)]);
    expect(r?.regulars).toEqual([
      expect.objectContaining({ key: '헬스장', gapDays: 4, maxGapDays: 10, prevGapDays: 3 }),
    ]);
  });

  it('많이 잔 곳은 하루만 들른 달에도 자주 간 곳으로 치지 않는다', () => {
    const drop = [3, 5, 7, 9].map((d) => stay(`2026-11-0${d}`, '12:00', '13:00', '본가', HOME2));
    const r = run([...nights('2026-10-01', 31, '본가', HOME2), ...nights(NOV, 30), ...drop]);
    expect(r?.regulars).toEqual([]);
  });

  it('오간 길은 두 방향을 합치고 지내는 곳을 앞에 쓴다', () => {
    const back = [1, 2].map((d) => stay(`2026-11-0${d}`, '12:30', '20:00', '집'));
    const r = run([...nights(NOV, 30), ...[1, 2].map(gym), ...back]);
    expect(r?.routes).toEqual([{ from: '집', to: '헬스장', count: 4 }]);
  });

  it('기록이 빠진 날은 연속 기록을 끊는다', () => {
    const r = run([...nights(NOV, 5), ...nights('2026-11-07', 3)]);
    expect(r?.streaks).toContainEqual({
      name: '집에서 잔 날',
      days: 5,
      from: '2026-11-01',
      to: '2026-11-05',
    });
    expect(r?.streaks).toContainEqual(expect.objectContaining({ name: '외출하지 않은 날', days: 5 }));
  });
});

describe('computeMonthStats — 새로 간 곳·주요 날·비교', () => {
  it('기록 초반에는 새로 간 곳을 세지 않는다', () => {
    const visit = stay('2026-11-20', '11:00', '12:00', '카페', NEW);
    expect(run([...nights(NOV, 30), visit])?.newPlaces).toBeNull();
    expect(run([...nights('2026-10-01', 61), visit])?.newPlaces).toEqual([
      { key: '카페', date: '2026-11-20', visitCount: 1 },
    ]);
  });

  it('주요 날에는 같은 날이 두 번 나오지 않는다', () => {
    const far = [5, 6].map((d) => stay(`2026-11-0${d}`, '11:00', '12:00', '카페', NEW));
    const r = run([...nights(NOV, 30), ...far]);
    expect(r?.keyDays.map((d) => d.date).sort()).toEqual(['2026-11-05', '2026-11-06']);
    expect(r?.keyDays[0].labels).toEqual(['카페']);
  });

  it('비교는 기록이 있는 날의 평균으로 하고, 한쪽이 10일 미만이면 하지 않는다', () => {
    const visits = [1, 2, 3, 4].map(gym);
    const r = run([...nights('2026-10-01', 31), ...nights(NOV, 14), ...visits]);
    expect(r?.compare?.places).toEqual([{ key: '헬스장', cur: 2, prev: 0 }]);
    expect(run([...nights('2026-10-01', 9), ...nights(NOV, 14)])?.compare).toBeNull();
  });
});
