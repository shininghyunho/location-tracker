import { describe, expect, it } from 'vitest';
import type { Stay } from '../../db/stays';
import { addDaysStr } from '../../lib/date';
import { buildDayHistory } from './computeDayStats';
import { computeWeekStats } from './computeWeekStats';

const HOME = { lat: 37.5665, lng: 126.978 };
const GYM = { lat: 37.5717, lng: 126.978 }; // HOME에서 약 0.6km
const FAR = { lat: 38.5665, lng: 126.978 }; // HOME에서 약 111km
const WEEK = '2026-11-30'; // 월요일
const PREV = [4, 3, 2, 1].map((n) => addDaysStr(WEEK, -7 * n));
const LATER = '2026-12-27';

let seq = 0;
function stay(date: string, from: string, to: string, label: string | null, at = HOME): Stay {
  const end = to === '24:00' ? `${addDaysStr(date, 1)}T00:00` : `${date}T${to}`;
  return {
    id: ++seq,
    start_ts: `${date}T${from}:00.000+09:00`,
    end_ts: `${end}:00.000+09:00`,
    ...at,
    label,
    source: 'collector',
    deleted: 0,
  };
}

const still = (date: string) => [stay(date, '00:00', '24:00', '집')];
// 10시에 나가 30분 이동, until까지 머물고 30분 뒤 귀가
const outing = (date: string, until = '12:00', label = '헬스장', at = GYM) => [
  stay(date, '00:00', '10:00', '집'),
  stay(date, '10:30', until, label, at),
  stay(date, `${until.slice(0, 2)}:30`, '24:00', '집'),
];
type DayPlan = (date: string) => Stay[];
const weekOf = (week: string, plan: Record<number, DayPlan> = {}) =>
  Array.from({ length: 7 }, (_, i) => (plan[i] ?? still)(addDaysStr(week, i))).flat();
const prevWeeks = (plan: Record<number, DayPlan> = {}) => PREV.flatMap((w) => weekOf(w, plan));

const run = (stays: Stay[], week = WEEK, today = LATER) =>
  computeWeekStats(
    buildDayHistory([...stays].sort((a, b) => (a.start_ts < b.start_ts ? -1 : 1))),
    week,
    today,
  );

describe('computeWeekStats — 외출', () => {
  it('외출 시간은 집 밖에 머문 시간과 이동 시간의 합이다', () => {
    const r = run([...prevWeeks(), ...weekOf(WEEK, { 1: outing })]);
    expect(r?.days[1]).toMatchObject({ outMs: 2.5 * 3_600_000, moves: 2, firstOutH: 10 });
    expect(r?.days[0]).toMatchObject({ outMs: 0, moves: 0, firstOutH: null });
  });

  it('여행 중 잔 숙소에 있던 시간은 외출로 세지 않는다', () => {
    const r = run([
      ...prevWeeks(),
      ...weekOf(WEEK, {
        2: (d) => [stay(d, '00:00', '10:00', '집'), stay(d, '12:00', '24:00', null, FAR)],
        3: (d) => [stay(d, '00:00', '10:00', null, FAR), stay(d, '12:00', '24:00', '집')],
      }),
    ]);
    expect(r?.days[2].outMs).toBe(2 * 3_600_000);
    expect(r?.days[3].outMs).toBe(2 * 3_600_000);
  });

  it('첫 이동 전에 기록이 3시간 넘게 비면 첫 외출 시각을 말하지 않는다', () => {
    const r = run(
      weekOf(WEEK, {
        0: (d) => [
          stay(d, '00:00', '07:00', '집'),
          stay(d, '12:00', '14:00', '집'),
          stay(d, '14:30', '16:00', '헬스장', GYM),
        ],
      }),
    );
    expect(r?.days[0]).toMatchObject({ moves: 1, firstOutH: null });
  });
});

describe('computeWeekStats — 유형', () => {
  const long: DayPlan = (d) => outing(d, '18:00');

  it('평일과 주말의 하루 평균 외출 시간이 2시간 이상 다르면 긴 쪽을 말한다', () => {
    const weekday = run([...prevWeeks(), ...weekOf(WEEK, { 0: long, 1: long, 2: long, 3: long, 4: long })]);
    expect(weekday?.type).toBe('평일 외출이 길었던 주');
    const weekend = run([
      ...prevWeeks(),
      ...weekOf(WEEK, { 0: outing, 1: outing, 2: outing, 5: long, 6: long }),
    ]);
    expect(weekend?.type).toBe('주말 외출이 길었던 주');
  });

  it('이동 거리가 주말에 몰리면 주말에 멀리 이동한 주', () => {
    const trip: DayPlan = (d) => outing(d, '15:00', '여행지', FAR);
    const r = run([...prevWeeks({ 0: outing }), ...weekOf(WEEK, { 5: trip })]);
    expect(r?.type).toBe('주말에 멀리 이동한 주');
  });

  it('기록이 5일보다 적으면 유형을 말하지 않고, 기록이 없는 주는 null', () => {
    const some = weekOf(WEEK).slice(0, 4);
    expect(run(some)).toMatchObject({ type: '기록이 부족한 주', split: null, compare: null });
    expect(run(some, addDaysStr(WEEK, 7))).toBeNull();
  });
});

describe('computeWeekStats — 장소별 습관', () => {
  it('직전 4주 평균과 견주고 집은 빼고 보여준다', () => {
    const r = run([
      ...prevWeeks({ 0: outing, 2: outing }),
      ...weekOf(WEEK, { 0: outing, 1: outing, 2: outing, 3: outing }),
    ]);
    expect(r?.habits).toEqual([
      { key: '헬스장', prevDays: [2, 2, 2, 2], days: 4, usualDays: 2, status: '평소보다 자주 감' },
    ]);
  });

  it('자주 가던 곳에 한 번도 안 갔으면 안 갔다고 알린다', () => {
    const r = run([...prevWeeks({ 0: outing }), ...weekOf(WEEK)]);
    expect(r?.habits).toMatchObject([{ key: '헬스장', days: 0, status: '이번 주는 안 감' }]);
  });

  it('직전 4주 중 2주만 간 곳은 이번 주에 3일 이상 가야 나온다', () => {
    const before = PREV.flatMap((w, i) => weekOf(w, i < 2 ? { 0: outing } : {}));
    expect(run([...before, ...weekOf(WEEK, { 0: outing, 1: outing })])?.habits).toEqual([]);
    expect(
      run([...before, ...weekOf(WEEK, { 0: outing, 1: outing, 2: outing })])?.habits,
    ).toHaveLength(1);
  });

  it('직전 4주에 기록이 빠진 날이 있으면 습관과 비교를 보여주지 않는다', () => {
    const r = run([...prevWeeks({ 0: outing }).slice(3), ...weekOf(WEEK, { 0: outing })]);
    expect(r).toMatchObject({ habits: [], compare: null });
  });
});

describe('computeWeekStats — 진행 중인 주', () => {
  const wed = addDaysStr(WEEK, 2);
  const untilWed = [
    ...outing(WEEK),
    ...still(addDaysStr(WEEK, 1)),
    stay(wed, '00:00', '11:00', '집'),
  ];

  it('지난 주들도 같은 요일·같은 시각까지만 센다', () => {
    // 지난 주 수요일 외출은 13시라 수요일 11시까지의 비교에는 들어가지 않는다
    const late: DayPlan = (d) => [
      stay(d, '00:00', '13:00', '집'),
      stay(d, '13:30', '15:00', '헬스장', GYM),
      stay(d, '15:30', '24:00', '집'),
    ];
    const r = run([...prevWeeks({ 0: outing, 2: late, 5: outing }), ...untilWed], WEEK, wed);
    expect(r?.cutoff).toEqual({ weekday: '수', time: '11:00' });
    expect(r?.compare?.prev).toMatchObject({ moves: 2, outDays: 1 });
    expect(r?.compare?.cur).toMatchObject({ moves: 2, outDays: 1 });
    expect(r?.habits).toMatchObject([{ prevDays: [1, 1, 1, 1], days: 1, status: '평소만큼 감' }]);
  });

  it('오늘 기록이 아직 없으면 어제까지로 비교한다', () => {
    const r = run([...prevWeeks(), ...untilWed.slice(0, -1)], WEEK, wed);
    expect(r).toMatchObject({ elapsedDays: 2, recordedDays: 2, cutoff: { weekday: '화', time: '24:00' } });
    expect(r?.compare).not.toBeNull();
  });
});
