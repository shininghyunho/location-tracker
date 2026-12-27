import { describe, expect, it } from 'vitest';
import type { Stay } from '../../db/stays';
import { addDaysStr } from '../../lib/date';
import { computeDayStats } from './computeDayStats';
import { buildDayHistory } from './dayHistory';

const HOME = { lat: 37.4048, lng: 126.6789 };
const FAR = { lat: 37.5, lng: 126.9 }; // HOME에서 약 22km
const NEW = { lat: 37.6, lng: 127.1 };
const TODAY = '2026-12-27';

let seq = 0;
function stay(date: string, from: string, to: string, label: string | null, at = HOME): Stay {
  const ts = (t: string) =>
    t === '24:00' ? `${addDaysStr(date, 1)}T00:00:00.000+09:00` : `${date}T${t}:00.000+09:00`;
  return { id: ++seq, start_ts: ts(from), end_ts: ts(to), ...at, label, source: 'collector', deleted: 0 };
}

// date 직전 n일 동안 매일 집에서 0~10시
const homeDays = (date: string, n: number) =>
  Array.from({ length: n }, (_, i) => stay(addDaysStr(date, i - n), '00:00', '10:00', '집'));

const run = (stays: Stay[], date: string, today = TODAY) =>
  computeDayStats(
    buildDayHistory([...stays].sort((a, b) => (a.start_ts < b.start_ts ? -1 : 1))),
    date,
    today,
  );

const D = '2026-12-10';

describe('computeDayStats — 발견', () => {
  it('처음 간 곳은 기록이 30일 이상 쌓인 뒤에만 알린다', () => {
    const visit = stay(D, '12:00', '13:00', '카페', NEW);
    expect(run([...homeDays(D, 29), visit], D)?.discoveries).toEqual([]);
    expect(run([...homeDays(D, 30), visit], D)?.discoveries).toContainEqual(
      expect.objectContaining({ kind: '처음', title: '카페' }),
    );
  });

  it('이름이 처음이어도 같은 자리에 이름 없이 머문 적이 있으면 처음이 아니다', () => {
    const before = stay('2026-12-01', '12:00', '13:00', null, NEW);
    const r = run([...homeDays(D, 30), before, stay(D, '12:00', '13:00', '카페', NEW)], D);
    expect(r?.discoveries.filter((d) => d.kind === '처음')).toEqual([]);
  });

  it('이름 없는 새 장소는 묶어서 개수로 알린다', () => {
    const r = run(
      [
        ...homeDays(D, 30),
        stay(D, '12:00', '13:00', null, NEW),
        stay(D, '14:00', '15:00', null, FAR),
        stay(D, '16:00', '17:00', null, NEW),
      ],
      D,
    );
    expect(r?.discoveries).toContainEqual(
      expect.objectContaining({ kind: '처음', title: '이름 없는 장소 2곳' }),
    );
  });

  it('30일 만부터 오랜만으로 본다', () => {
    const gap = (last: string) =>
      run([stay(last, '12:00', '13:00', '카페'), stay(D, '12:00', '13:00', '카페')], D)
        ?.discoveries;
    expect(gap(addDaysStr(D, -29))).toEqual([]);
    expect(gap(addDaysStr(D, -30))).toEqual([
      { kind: '오랜만', title: '카페', text: '30일 만에 다시 갔습니다.' },
    ]);
  });

  it('10번째 방문을 알리고, 10분 안에 이어진 조각은 방문으로 세지 않는다', () => {
    const past = homeDays(D, 9);
    expect(run([...past, stay(D, '00:00', '10:00', '집')], D)?.discoveries).toEqual([
      { kind: '횟수', title: '집', text: '10번째 방문입니다.' },
    ]);
    const split = [stay(D, '00:00', '05:00', '집'), stay(D, '05:05', '10:00', '집')];
    expect(run([...homeDays(D, 8), ...split], D)?.discoveries).toEqual([]);
  });

  it('30일 동안 없던 이동 거리면 기록으로 알린다', () => {
    const trip = (d: string) => stay(d, '11:00', '12:00', '회사', FAR);
    const day = [stay(D, '00:00', '10:00', '집'), trip(D)];
    const records = (stays: Stay[]) =>
      run(stays, D)?.discoveries.filter((d) => d.kind === '기록');
    expect(records([...homeDays(D, 40), ...day])).toEqual([
      expect.objectContaining({ title: '이동 거리 22.2km', text: '기록을 시작한 뒤 가장 많습니다.' }),
    ]);
    expect(records([...homeDays(D, 40), trip(addDaysStr(D, -35)), ...day])).toEqual([
      expect.objectContaining({ text: '11월 5일 이후 가장 많습니다.' }),
    ]);
    expect(records([...homeDays(D, 40), trip(addDaysStr(D, -5)), ...day])).toEqual([]);
  });
});

describe('computeDayStats — 평소와 비교', () => {
  it('같은 평일·주말끼리의 중앙값과 1시간·30% 이상 다르면 알린다', () => {
    const r = run([...homeDays(D, 14), stay(D, '00:00', '20:00', '집')], D);
    expect(r?.usual).toEqual([{ key: '집', ms: 20 * 3_600_000, usualMs: 10 * 3_600_000 }]);
    expect(run([...homeDays(D, 14), stay(D, '00:00', '11:00', '집')], D)?.usual).toEqual([]);
  });

  it('간 날이 5일보다 적거나 아직 끝나지 않은 오늘이면 비교하지 않는다', () => {
    const day = stay(D, '00:00', '20:00', '집');
    expect(run([...homeDays(D, 4), day], D)?.usual).toEqual([]);
    expect(run([...homeDays(D, 14), day], D, D)?.usual).toEqual([]);
  });
});

describe('computeDayStats — 전날과 비교', () => {
  const prev = addDaysStr(D, -1);
  const prevDay = [
    stay(prev, '00:00', '10:00', '집'),
    stay(prev, '11:00', '12:00', '회사', FAR),
    stay(prev, '20:00', '21:00', '카페', NEW),
  ];
  const day = stay(D, '00:00', '15:00', '집');

  it('오늘이면 전날도 마지막 기록 시각까지만 센다', () => {
    const r = run([...prevDay, day], D, D);
    expect(r?.cutoff).toBe('15:00');
    expect(r?.prevTotals).toMatchObject({ moves: 1, places: 2 });
  });

  it('지난 날이면 전날 하루 전체와 비교하고, 전날 기록이 없으면 null', () => {
    const r = run([...prevDay, day], D);
    expect(r?.cutoff).toBeNull();
    expect(r?.prevTotals?.places).toBe(3);
    expect(run([day], D)?.prevTotals).toBeNull();
  });
});

describe('computeDayStats — 하루 구성', () => {
  it('자정을 넘긴 체류는 그날 안쪽만 센다', () => {
    const overnight = { ...stay('2026-12-09', '22:00', '24:00', '집'), end_ts: `${D}T08:00:00.000+09:00` };
    const r = run([overnight, stay(D, '09:00', '10:00', '회사', FAR)], D);
    expect(r?.places.map((p) => [p.key, p.durationMs / 3_600_000])).toEqual([
      ['집', 8],
      ['회사', 1],
    ]);
    expect(r?.spans).toEqual([
      { key: '집', fromH: 0, toH: 8 },
      { key: null, fromH: 8, toH: 9 },
      { key: '회사', fromH: 9, toH: 10 },
    ]);
  });

  it('체류가 없는 날과 전날이 자정에 끝난 날은 null', () => {
    expect(run([stay('2026-12-09', '10:00', '24:00', '집')], D)).toBeNull();
  });

  it('하루 유형을 정한다', () => {
    expect(run([stay(D, '00:00', '22:00', '집')], D)?.type).toBe('한곳에 오래 머문 날');
    expect(run([stay(D, '00:00', '05:00', '집')], D)?.type).toBe('기록이 부족한 날');
    expect(run([stay(D, '00:00', '05:00', '집')], D, D)?.type).toBe('아직 진행 중인 하루');
    expect(run([stay(D, '00:00', '15:00', '집')], D)?.type).toBe('평소와 비슷한 날');
  });
});
