import { describe, expect, it } from 'vitest';
import { matchesPlaceName, normalizeForSearch } from './searchMatch';

describe('normalizeForSearch', () => {
  it('공백을 빼고 소문자로 바꾸고 전각을 반각으로 모은다', () => {
    expect(normalizeForSearch(' 우리 집 ')).toBe('우리집');
    expect(normalizeForSearch('Ｃａｆｅ')).toBe('cafe');
    expect(normalizeForSearch('GYM')).toBe('gym');
  });
});

describe('matchesPlaceName', () => {
  it('기존 부분 일치는 그대로 된다', () => {
    expect(matchesPlaceName('우리 집', '집')).toBe(true);
    expect(matchesPlaceName('스타벅스 강남점', '강남')).toBe(true);
    expect(matchesPlaceName('집', '회사')).toBe(false);
    expect(matchesPlaceName('집', '')).toBe(true);
  });

  it('공백이 달라도 찾는다', () => {
    expect(matchesPlaceName('카페', '카 페')).toBe(true);
    expect(matchesPlaceName('우리 집', '우리집')).toBe(true);
    expect(matchesPlaceName('우리집', '우리 집')).toBe(true);
  });

  it('대소문자가 달라도 찾는다', () => {
    expect(matchesPlaceName('Cafe', 'cafe')).toBe(true);
    expect(matchesPlaceName('cafe', 'CAFE')).toBe(true);
    expect(matchesPlaceName('GYM 헬스장', 'gym')).toBe(true);
  });

  it('초성만으로 찾는다', () => {
    expect(matchesPlaceName('집', 'ㅈ')).toBe(true);
    expect(matchesPlaceName('집밥', 'ㅈㅂ')).toBe(true);
    expect(matchesPlaceName('우리 집', 'ㅇㄹㅈ')).toBe(true);
    expect(matchesPlaceName('카페', 'ㅋㅍ')).toBe(true);
    expect(matchesPlaceName('집', 'ㄱ')).toBe(false);
    expect(matchesPlaceName('집밥', 'ㅈㄱ')).toBe(false);
  });

  it('음절과 초성을 섞어도 찾는다', () => {
    expect(matchesPlaceName('집밥', '집ㅂ')).toBe(true);
    expect(matchesPlaceName('집밥', 'ㅈ밥')).toBe(true);
  });

  it('쌍자음 초성은 따로 견준다', () => {
    expect(matchesPlaceName('까페', 'ㄲㅍ')).toBe(true);
    expect(matchesPlaceName('까페', 'ㄱㅍ')).toBe(false);
  });

  it('자판에서 겹자음으로 합쳐진 초성도 나눠서 찾는다', () => {
    expect(matchesPlaceName('강서', 'ㄳ')).toBe(true);
    expect(matchesPlaceName('백석', 'ㅄ')).toBe(true);
    expect(matchesPlaceName('라거', 'ㄺ')).toBe(true);
    expect(matchesPlaceName('강남', 'ㄳ')).toBe(false);
  });

  it('검색어가 이름보다 길면 맞지 않는다', () => {
    expect(matchesPlaceName('집', '집밥')).toBe(false);
    expect(matchesPlaceName('집', 'ㅈㅂ')).toBe(false);
  });
});
