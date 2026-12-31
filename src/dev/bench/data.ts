import type { NewPoint } from '../../db/points';
import type { NewStay } from '../../db/stays';
import { addDaysStr } from '../../lib/date';
import { toLocalIso } from '../../lib/localIso';

// 성능 측정용 가짜 기록. 개수와 마지막 날짜가 같으면 항상 같은 값이 나온다. 실제 위치 기록은 쓰지 않는다.
// 1분에 좌표 1개. 매일 집 → 회사 → 카페 → 집을 오가고, 이동에는 30분이 걸린다
const OFFSET_MIN = 9 * 60;
const HOME = [37.5, 127.0] as const;
const WORK = [37.57, 126.98] as const;
const cafe = (day: number) => [37.52 + (day % 5) * 0.01, 127.03 + (day % 4) * 0.01] as const;

// [끝나는 시각(분), 그때의 장소]. 앞 구간과 장소가 다르면 이동 구간이다
function schedule(day: number) {
  return [
    [480, HOME],
    [510, WORK],
    [1080, WORK],
    [1110, cafe(day)],
    [1170, cafe(day)],
    [1200, HOME],
    [1440, HOME],
  ] as const;
}

function position(day: number, minute: number): readonly [number, number] {
  let from: readonly [number, number] = HOME;
  let start = 0;
  for (const [end, to] of schedule(day)) {
    if (minute < end) {
      const ratio = (minute - start) / (end - start);
      return [from[0] + (to[0] - from[0]) * ratio, from[1] + (to[1] - from[1]) * ratio];
    }
    from = to;
    start = end;
  }
  return HOME;
}

// 0 이상 1 미만의 정해진 값
const noise = (n: number) => ((n * 2654435761) % 1000) / 1000;

export function benchDates(count: number, endDate: string): string[] {
  const days = Math.ceil(count / 1440);
  return Array.from({ length: days }, (_, i) => addDaysStr(endDate, i - days + 1));
}

const midnight = (date: string) => Date.parse(`${date}T00:00:00+09:00`);
const iso = (ms: number) => toLocalIso(ms, OFFSET_MIN);

// 150만 개를 한 배열에 담지 않도록 나눠서 만든다. 마지막 좌표는 endDate 23:59다
export function* benchPoints(count: number, endDate: string, size = 10_000): Generator<NewPoint[]> {
  const dates = benchDates(count, endDate);
  const skip = dates.length * 1440 - count;
  let batch: NewPoint[] = [];
  for (let i = skip; i < dates.length * 1440; i++) {
    const day = Math.floor(i / 1440);
    const minute = i % 1440;
    const [lat, lng] = position(day, minute);
    batch.push({
      ts: iso(midnight(dates[day]) + minute * 60_000),
      // ±약 10m
      lat: lat + (noise(i) - 0.5) * 0.0002,
      lng: lng + (noise(i + 1) - 0.5) * 0.0002,
      accuracy_m: 5 + Math.floor(noise(i + 2) * 25),
      source: 'collector',
    });
    if (batch.length === size) {
      yield batch;
      batch = [];
    }
  }
  if (batch.length) yield batch;
}

// 위 좌표에 맞는 체류. 하루에 회사·카페·집 3개이고, 집은 다음 날 아침까지 이어진다
export function benchStays(count: number, endDate: string): NewStay[] {
  const dates = benchDates(count, endDate);
  const first = midnight(dates[0]) + (dates.length * 1440 - count) * 60_000;
  const last = midnight(endDate) + 1439 * 60_000;
  const stays: NewStay[] = [];
  const add = (start: number, end: number, [lat, lng]: readonly [number, number], label: string) => {
    if (end <= first) return;
    stays.push({
      start_ts: iso(Math.max(start, first)),
      end_ts: iso(Math.min(end, last)),
      lat,
      lng,
      label,
      source: 'collector',
    });
  };
  add(midnight(dates[0]), midnight(dates[0]) + 480 * 60_000, HOME, '집');
  dates.forEach((date, day) => {
    const at = (minute: number) => midnight(date) + minute * 60_000;
    add(at(510), at(1080), WORK, '회사');
    add(at(1110), at(1170), cafe(day), `카페 ${day % 20}`);
    add(at(1200), at(1440 + 480), HOME, '집');
  });
  return stays;
}
