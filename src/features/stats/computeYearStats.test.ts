import { describe, expect, it } from 'vitest';
import { computeYearStats } from './computeYearStats';
import type { Stay } from '../../db/stays';
import { addDaysStr } from '../../lib/date';

const HOME = { lat: 37.4048, lng: 126.6789 };
const FAR = { lat: 37.5, lng: 126.9 }; // 약 22km — radiusM 밖 확실

let seq = 0;
function stay(
  start_ts: string,
  end_ts: string,
  label: string | null,
  place: { lat: number; lng: number } = HOME,
): Stay {
  return { id: ++seq, start_ts, end_ts, lat: place.lat, lng: place.lng, label, source: 'collector', deleted: 0 };
}

// from부터 n일 동안 매일 10~11시 방문
function daily(label: string | null, from: string, n: number, hour = 10): Stay[] {
  return Array.from({ length: n }, (_, i) => {
    const d = addDaysStr(from, i);
    return stay(`${d}T${hour}:00:00.000+09:00`, `${d}T${hour + 1}:00:00.000+09:00`, label);
  });
}

const sorted = (...groups: Stay[][]) =>
  groups.flat().sort((a, b) => (a.start_ts < b.start_ts ? -1 : 1));

const TODAY = '2026-12-27';

describe('computeYearStats — 많이 간 곳', () => {
  it('방문 횟수 순으로 10곳까지, 이름 없는 장소는 빼고 횟수만 따로 준다', () => {
    const many = Array.from({ length: 12 }, (_, i) => daily(`장소${i}`, '2026-03-01', i + 1, 10));
    const r = computeYearStats(sorted(...many, daily(null, '2026-05-01', 20)), [], 2026, TODAY);
    expect(r.topPlaces).toHaveLength(10);
    expect(r.topPlaces[0]).toMatchObject({ key: '장소11', visitCount: 12 });
    expect(r.unlabeledVisits).toBe(20);
  });
});

describe('computeYearStats — 새로 자주 가는 곳 / 발길이 끊긴 곳', () => {
  it('하반기에 3배 이상 늘고 최근에도 가는 곳만 새로 자주 가는 곳이다', () => {
    const r = computeYearStats(
      sorted(
        daily('집', '2026-01-01', 40),
        daily('집', '2026-11-01', 40),
        daily('헬스장', '2026-06-01', 5, 14),
        daily('헬스장', '2026-11-01', 15, 14),
        daily('카페', '2026-06-01', 6, 17),
        daily('카페', '2026-11-01', 15, 17), // 2.5배라 제외
        daily('회사', '2026-07-01', 30, 20), // 늘었지만 이미 끊김
      ),
      [],
      2026,
      TODAY,
    );
    expect(r.rising).toEqual([{ key: '헬스장', firstHalf: 5, secondHalf: 15 }]);
    expect(r.gone.map((g) => g.key)).toEqual(['회사']);
  });

  it('90일까지는 끊긴 곳이 아니고 91일부터 끊긴 곳이다', () => {
    const visits = daily('카페', '2026-03-01', 10); // 마지막 방문 3월 10일
    expect(computeYearStats(visits, [], 2026, '2026-06-08').gone).toEqual([]);
    expect(computeYearStats(visits, [], 2026, '2026-06-09').gone).toEqual([
      { key: '카페', lastDate: '2026-03-10', daysAgo: 91, visitCount: 10 },
    ]);
  });

  it('지난 연도는 오늘이 아니라 12월 31일 기준으로 판정한다', () => {
    const visits = daily('카페', '2025-11-01', 10);
    expect(computeYearStats(visits, [], 2025, TODAY).gone).toEqual([]);
  });

  it('한쪽 반기의 기록이 30일보다 적으면 반기 비교를 하지 않는다', () => {
    const r = computeYearStats(
      sorted(daily('집', '2026-01-01', 40), daily('회사', '2026-07-01', 29)),
      [],
      2026,
      '2026-07-29',
    );
    expect(r).toMatchObject({ halvesReady: false, halfTop: null, rising: [] });
  });
});

describe('computeYearStats — 월별 이동 거리', () => {
  it('이동을 시작한 달에 거리를 더하고, 작년 기록이 없으면 null이다', () => {
    const r = computeYearStats(
      [
        stay('2026-03-01T09:00:00.000+09:00', '2026-03-01T10:00:00.000+09:00', '집'),
        stay('2026-03-01T10:30:00.000+09:00', '2026-03-01T12:00:00.000+09:00', '회사', FAR),
      ],
      [],
      2026,
      TODAY,
    );
    expect(r.monthlyM[2]).toBeGreaterThan(20_000);
    expect(r.monthlyM.filter((m) => m > 0)).toHaveLength(1);
    expect(r.prevMonthlyM).toBeNull();
  });

  it('열흘 이상 빈 달만 알리고, 이번 달은 오늘까지만 센다', () => {
    const r = computeYearStats(
      sorted(
        daily('집', '2026-08-01', 21), // 31일 중 10일 빔
        daily('집', '2026-09-01', 21), // 30일 중 9일 빔
        daily('집', '2026-10-01', 3), // 오늘이 3일이라 빈 날 없음
      ),
      [],
      2026,
      '2026-10-03',
    );
    expect(r.sparseMonths).toEqual([{ month: 8, days: 21 }]);
  });

  it('자정에 끝난 체류는 다음 날을 기록한 날로 세지 않는다', () => {
    const r = computeYearStats(
      [stay('2026-08-01T10:00:00.000+09:00', '2026-08-02T00:00:00.000+09:00', '집')],
      [],
      2026,
      TODAY,
    );
    expect(r.sparseMonths).toEqual([{ month: 8, days: 1 }]);
  });
});

describe('computeYearStats — 작년과 비교', () => {
  it('올해는 작년의 같은 날짜까지만 비교한다', () => {
    const r = computeYearStats(
      daily('집', '2026-01-01', 40),
      daily('집', '2025-01-01', 200),
      2026,
      '2026-02-09',
    );
    expect(r.compare).toMatchObject({ prevDays: 40, curDays: 40, places: [] });
  });

  it('작년에 없는 2월 29일이 끼어도 비교한다', () => {
    const r = computeYearStats(
      daily('집', '2028-01-01', 59),
      daily('집', '2027-01-01', 200),
      2028,
      '2028-02-28',
    );
    expect(r.compare?.prevDays).toBe(59);
  });

  it('괄호 앞 이름이 같은 장소는 합치고, 차이가 큰 순서로 준다', () => {
    const r = computeYearStats(
      sorted(
        daily('헬스장', '2026-01-01', 30),
        daily('헬스장(강남역)', '2026-03-01', 20),
        daily('카페', '2026-05-01', 5),
      ),
      daily('헬스장', '2025-01-01', 30),
      2026,
      TODAY,
    );
    expect(r.compare?.places).toEqual([
      { name: '헬스장', labelCount: 2, prev: 30, cur: 50 },
      { name: '카페', labelCount: 1, prev: 0, cur: 5 },
    ]);
  });

  it('작년 기록이 30일보다 적으면 비교하지 않는다', () => {
    const r = computeYearStats(
      daily('집', '2026-01-01', 40),
      daily('집', '2025-01-01', 29),
      2026,
      TODAY,
    );
    expect(r.compare).toBeNull();
  });
});
