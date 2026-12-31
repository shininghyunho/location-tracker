import { describe, expect, it } from 'vitest';
import { detectStays } from '../../features/stays/detectStays';
import { benchPoints, benchStays } from './data';
import { summarize } from './summary';

const points = (count: number) => [...benchPoints(count, '2026-12-31', 1000)].flat();

describe('성능 측정용 가짜 기록', () => {
  it('정한 개수를 만들고 마지막 좌표는 endDate 23:59다', () => {
    const made = points(3000);
    expect(made).toHaveLength(3000);
    expect(made.at(-1)!.ts).toBe('2026-12-31T23:59:00.000+09:00');
  });

  it('개수가 같으면 항상 같다', () => {
    expect(points(2000)).toEqual(points(2000));
  });

  // 가짜 체류가 좌표와 어긋나면 측정 조건이 실제 앱과 달라진다
  it('체류 판정 결과가 가짜 체류의 장소와 순서에 맞는다', () => {
    const made = points(1440 * 3);
    const { finalized, ongoing } = detectStays(made.map((p, id) => ({ ...p, id })));
    const detected = [...finalized, ongoing!];
    const stays = benchStays(1440 * 3, '2026-12-31');
    expect(detected).toHaveLength(stays.length);
    detected.forEach((d, i) => expect(d.lat).toBeCloseTo(stays[i].lat, 2));
  });
});

describe('summarize', () => {
  it('중앙값과 p95를 구한다', () => {
    const values = Array.from({ length: 100 }, (_, i) => 100 - i);
    expect(summarize(values)).toEqual({ runs: 100, medianMs: 50.5, p95Ms: 95 });
  });

  it('잰 횟수가 적으면 p95는 가장 느린 값이다', () => {
    expect(summarize([3, 9, 1]).p95Ms).toBe(9);
  });
});
