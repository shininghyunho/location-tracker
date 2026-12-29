import { describe, expect, it } from 'vitest';
import { canCall, isInKorea, mergeSuggestions, normalizeQuota } from './placeSuggest';
import type { KakaoPlaceDoc } from './placeSuggest';

function doc(id: string, name: string, distance: string, category = '음식점 > 한식'): KakaoPlaceDoc {
  return { id, place_name: name, distance, category_name: category };
}

describe('mergeSuggestions', () => {
  it('카테고리 배치를 거리순으로 합치고 상위 5개만 남긴다', () => {
    const merged = mergeSuggestions([
      [doc('1', '식당A', '40'), doc('2', '식당B', '15')],
      [doc('3', '카페C', '10', '음식점 > 카페 > 디저트카페'), doc('4', '카페D', '90')],
      [doc('5', '마트E', '60'), doc('6', '마트F', '70')],
    ]);
    expect(merged.map((p) => p.name)).toEqual(['카페C', '식당B', '식당A', '마트E', '마트F']);
    expect(merged[0]).toEqual({ name: '카페C', distanceM: 10, category: '디저트카페' });
  });

  it('같은 장소 id는 한 번만 남긴다', () => {
    const merged = mergeSuggestions([[doc('1', '식당A', '40')], [doc('1', '식당A', '40')]]);
    expect(merged).toHaveLength(1);
  });
});

describe('isInKorea', () => {
  it.each([
    ['서울', 37.5665, 126.978],
    ['부산 영도', 35.05, 129.09],
    ['거제 홍도', 34.53, 128.73],
    ['마라도', 33.12, 126.27],
    ['백령도', 37.97, 124.63],
    ['강원 고성', 38.6, 128.36],
    ['울릉도', 37.5, 130.87],
    ['독도', 37.24, 131.87],
  ])('%s는 국내다', (_, lat, lng) => {
    expect(isInKorea(lat, lng)).toBe(true);
  });

  it.each([
    ['대마도 북쪽 끝', 34.7, 129.45],
    ['후쿠오카', 33.59, 130.4],
    ['고토 열도', 32.7, 128.84],
    ['도쿄', 35.68, 139.77],
    ['칭다오', 36.07, 120.38],
    ['평양', 39.02, 125.75],
    ['로스앤젤레스', 34.05, -118.24],
    ['시드니', -33.87, 151.21],
  ])('%s는 국내가 아니다', (_, lat, lng) => {
    expect(isInKorea(lat, lng)).toBe(false);
  });
});

describe('quota', () => {
  it('날짜가 바뀌면 사용량과 차단이 리셋된다', () => {
    const y = { date: '2026-07-24', used: 99, blocked: true };
    expect(normalizeQuota(y, '2026-07-25')).toEqual({ date: '2026-07-25', used: 0, blocked: false });
    expect(normalizeQuota(null, '2026-07-25')).toEqual({
      date: '2026-07-25',
      used: 0,
      blocked: false,
    });
  });

  it('상한을 넘기거나 차단된 날은 호출을 막는다', () => {
    const base = { date: '2026-07-25', used: 0, blocked: false };
    expect(canCall(base, 8, 100)).toBe(true);
    expect(canCall({ ...base, used: 92 }, 8, 100)).toBe(true);
    expect(canCall({ ...base, used: 93 }, 8, 100)).toBe(false);
    expect(canCall({ ...base, blocked: true }, 8, 100)).toBe(false);
  });
});
