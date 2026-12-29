import { describe, expect, it } from 'vitest';
import { parseLatLng, parseTimeline } from './parseTimeline';

describe('parseLatLng — 구글 좌표 문자열 파싱', () => {
  it('도 기호 붙은 "lat°, lng°" 형식을 [lat, lng]로 파싱한다', () => {
    expect(parseLatLng('37.4058816°, 126.6787599°')).toEqual([37.4058816, 126.6787599]);
  });

  it('빈 파트("37.40,")는 Number("")=0으로 통과하지 못하게 null', () => {
    expect(parseLatLng('37.40,')).toBeNull();
  });

  it('숫자가 아니면 null', () => {
    expect(parseLatLng('abc, 126.67')).toBeNull();
  });

  it('위경도 범위를 벗어나면 null', () => {
    expect(parseLatLng('91, 126.67')).toBeNull();
    expect(parseLatLng('37.40, 181')).toBeNull();
  });

  it('파트가 2개가 아니면 null', () => {
    expect(parseLatLng('37.40')).toBeNull();
    expect(parseLatLng('37.40, 126.67, 5')).toBeNull();
  });
});

describe('시간대 — 기록을 남긴 곳의 시계로 저장한다', () => {
  const place = { topCandidate: { placeLocation: { latLng: '40.7°, -74.0°' } } };
  const pathAt = (time: string) => ({ timelinePath: [{ point: '40.7°, -74.0°', time }] });

  it('방문에 적힌 그 장소의 시간대를 쓴다. 시각에 붙은 폰의 시간대는 쓰지 않는다', () => {
    const { stays } = parseTimeline({
      semanticSegments: [
        {
          startTime: '2026-07-25T09:00:00.000+09:00',
          endTime: '2026-07-25T10:30:00.000+09:00',
          startTimeTimezoneUtcOffsetMinutes: -240,
          endTimeTimezoneUtcOffsetMinutes: -240,
          visit: place,
        },
      ],
    });
    expect(stays[0].start_ts).toBe('2026-07-24T20:00:00.000-04:00');
    expect(stays[0].end_ts).toBe('2026-07-24T21:30:00.000-04:00');
  });

  it('시간대가 없는 점은 시각이 가장 가까운 방문의 시간대를 쓴다', () => {
    const visit = (day: string, offset: number) => ({
      startTime: `${day}T00:00:00Z`,
      endTime: `${day}T01:00:00Z`,
      startTimeTimezoneUtcOffsetMinutes: offset,
      endTimeTimezoneUtcOffsetMinutes: offset,
      visit: place,
    });
    const { points } = parseTimeline({
      semanticSegments: [
        visit('2026-07-20', 540),
        pathAt('2026-07-20T02:00:00Z'),
        pathAt('2026-07-23T22:00:00Z'),
        visit('2026-07-24', -240),
        pathAt('2026-07-25T02:00:00Z'),
      ],
    });
    expect(points.map((p) => p.ts)).toEqual([
      '2026-07-20T11:00:00.000+09:00',
      '2026-07-23T18:00:00.000-04:00',
      '2026-07-24T22:00:00.000-04:00',
    ]);
  });

  it('파일에 장소의 시간대가 하나도 없으면 시각에 붙은 시간대를 쓴다', () => {
    const { points } = parseTimeline({ semanticSegments: [pathAt('2026-07-25T02:00:00+02:00')] });
    expect(points[0].ts).toBe('2026-07-25T02:00:00.000+02:00');
  });
});

describe('parseTimeline — visit→stay, path·rawSignals→point 매핑', () => {
  it('visit을 stay로, timelinePath·rawSignals를 point로 매핑한다', () => {
    const { stays, points } = parseTimeline({
      semanticSegments: [
        {
          startTime: '2026-07-24T15:00:00Z',
          endTime: '2026-07-24T16:00:00Z',
          startTimeTimezoneUtcOffsetMinutes: 540,
          endTimeTimezoneUtcOffsetMinutes: 540,
          visit: { topCandidate: { placeLocation: { latLng: '37.4048°, 126.6789°' } } },
          timelinePath: [{ point: '37.4050°, 126.6790°', time: '2026-07-24T15:30:00Z' }],
        },
      ],
      rawSignals: [
        {
          position: {
            LatLng: '37.4052°, 126.6791°',
            accuracyMeters: 12,
            timestamp: '2026-07-24T15:40:00Z',
          },
        },
      ],
    });
    expect(stays).toEqual([
      {
        start_ts: '2026-07-25T00:00:00.000+09:00',
        end_ts: '2026-07-25T01:00:00.000+09:00',
        lat: 37.4048,
        lng: 126.6789,
        label: null,
        source: 'import',
      },
    ]);
    expect(points).toEqual([
      {
        ts: '2026-07-25T00:30:00.000+09:00',
        lat: 37.405,
        lng: 126.679,
        accuracy_m: null,
        source: 'import',
      },
      {
        ts: '2026-07-25T00:40:00.000+09:00',
        lat: 37.4052,
        lng: 126.6791,
        accuracy_m: 12,
        source: 'import',
      },
    ]);
  });

  it('좌표나 시각이 깨진 항목은 건너뛴다', () => {
    const { stays, points } = parseTimeline({
      semanticSegments: [
        {
          startTime: '2026-07-24T15:00:00Z',
          endTime: '2026-07-24T16:00:00Z',
          visit: { topCandidate: { placeLocation: { latLng: '91°, 126.6789°' } } },
          timelinePath: [{ point: '37.4050°, 126.6790°', time: 'broken' }],
        },
      ],
      rawSignals: [{ position: { LatLng: '37.4052°, 126.6791°' } }],
    });
    expect(stays).toEqual([]);
    expect(points).toEqual([]);
  });

  it('빈 파일이면 빈 결과', () => {
    expect(parseTimeline({})).toEqual({ stays: [], points: [] });
  });
});
