import { describe, expect, it } from 'vitest';
import type { YearStatsResult } from './computeYearStats';
import { josa } from '../../i18n/josa';
import { yearSummary } from './yearSummary';

const EMPTY: YearStatsResult = {
  refDate: '2026-12-27',
  topPlaces: [],
  unlabeledVisits: 0,
  halvesReady: true,
  halfTop: null,
  rising: [],
  gone: [],
  monthlyM: Array(12).fill(0),
  prevMonthlyM: null,
  sparseMonths: [],
  compare: null,
};

const lines = (over: Partial<YearStatsResult>) =>
  yearSummary({ ...EMPTY, ...over }).map((l) => l.map((p) => p.text).join(''));

const compare = (moves: number, dist: number) => ({
  prevDays: 100,
  curDays: 100,
  movesPerDay: { prev: 100, cur: moves },
  distancePerDayM: { prev: 100, cur: dist },
  places: [],
});

describe('josa', () => {
  it('받침·ㄹ받침·괄호·숫자·영문을 구분한다', () => {
    expect(josa('카페', '은는')).toBe('는');
    expect(josa('집', '은는')).toBe('은');
    expect(josa('집(행복빌리지)', '으로')).toBe('로');
    expect(josa('사무실', '으로')).toBe('로');
    expect(josa('집', '으로')).toBe('으로');
    expect(josa('카페1', '은는')).toBe('은');
    expect(josa('GYM', '은는')).toBe('은(는)');
  });
});

describe('yearSummary', () => {
  it('알릴 변화가 없으면 문장이 없다', () => {
    expect(lines({})).toEqual([]);
    expect(lines({ halfTop: { first: '집', second: '집' }, compare: compare(105, 95) })).toEqual([]);
  });

  it('머문 곳이 바뀐 문장에 나온 장소는 끊긴 곳 문장에서 건너뛴다', () => {
    const gone = [
      { key: '옛집', lastDate: '2026-08-19', daysAgo: 130, visitCount: 336 },
      { key: '스터디카페', lastDate: '2026-07-26', daysAgo: 154, visitCount: 101 },
    ];
    expect(lines({ halfTop: { first: '옛집', second: '새집' }, gone })).toEqual([
      '하반기에 가장 오래 머문 곳이 옛집에서 새집으로 바뀌었습니다.',
      '스터디카페는 101번 갔지만 7월 26일 이후로는 가지 않았습니다.',
    ]);
  });

  it('이동이 많은 달은 나머지 달 평균의 2배 이상일 때만 알린다', () => {
    const months = (last: number) => [100_000, 100_000, last, ...Array(9).fill(0)];
    expect(lines({ monthlyM: months(190_000) })).toEqual([]);
    expect(lines({ monthlyM: months(250_000) })).toEqual([
      '가장 많이 이동한 달은 3월, 250km입니다. 나머지 달 평균의 2.5배입니다.',
    ]);
  });

  it('전년 대비 10% 이상 달라진 쪽만 숫자로 말한다', () => {
    expect(lines({ compare: compare(122, 98) })).toEqual([
      '전년보다 하루 이동 횟수는 22% 늘었고, 하루 이동 거리는 비슷합니다.',
    ]);
    expect(lines({ compare: compare(100, 70) })).toEqual([
      '전년보다 하루 이동 횟수는 비슷하고, 하루 이동 거리는 30% 줄었습니다.',
    ]);
  });
});
