import { addDaysStr } from './date';
import { deviceOffsetMin, toLocalIso } from './localIso';

// 하루는 기록을 남긴 곳의 시계로 나눈다(ADR-027). 저장된 시각에는 두 가지 값이 들어 있다.
// - 실제 시각(Date.parse): 앞뒤 순서와 시간 길이는 반드시 이 값으로 구한다. 글자 순서로 비교하면
//   시간대가 섞였을 때 순서가 틀린다
// - 현지 시각(wallMs): 날짜·자정·몇 시인지는 이 값으로 구한다

const MIN_MS = 60_000;

/** 두 시각의 앞뒤. 정렬에 쓴다 */
export const compareTs = (a: string, b: string) => Date.parse(a) - Date.parse(b);

/** 현지 시계의 날짜와 시각을 숫자로 바꾼 값. dayMs와만 비교한다 */
export const wallMs = (ts: string) => Date.parse(ts.replace(/(Z|[+-]\d\d:\d\d)$/, 'Z'));

/** 그 날짜의 현지 자정. wallMs와만 비교한다 */
export const dayMs = (date: string) => Date.parse(`${date}T00:00:00Z`);

export const offsetMinOf = (ts: string) => Math.round((wallMs(ts) - Date.parse(ts)) / MIN_MS);

// 폰의 시간대에서 서머타임이 시작하거나 끝나 두 시각의 시간대 표기가 달라진 것인지
const isDeviceClock = (ts: string) => deviceOffsetMin(Date.parse(ts)) === offsetMinOf(ts);

// 한 장소에서는 시간대가 바뀌지 않는다. 서머타임이 아닌데 표기가 다르면 폰이 시간대를 늦게 바꾼 것이므로
// ts를 기준 시각(reference)의 시간대로 고쳐 쓴다. 실제 시각은 그대로다
export function matchOffset(ts: string, reference: string): string {
  const offset = offsetMinOf(reference);
  if (offsetMinOf(ts) === offset || (isDeviceClock(ts) && isDeviceClock(reference))) return ts;
  return toLocalIso(Date.parse(ts), offset);
}

export interface DayPiece {
  date: string;
  fromMs: number; // 현지 시각(wallMs)
  toMs: number;
  ms: number; // 실제로 흐른 시간. 서머타임이 바뀐 날은 toMs - fromMs와 다르다
}

/** 한 구간을 현지 자정마다 나눈다. 자정에 끝난 구간은 다음 날을 포함하지 않는다 */
export function splitByDay(startTs: string, endTs: string): DayPiece[] {
  const startWall = wallMs(startTs);
  const endWall = wallMs(endTs);
  const startOffset = offsetMinOf(startTs);
  const followsDevice =
    offsetMinOf(endTs) !== startOffset && isDeviceClock(startTs) && isDeviceClock(endTs);
  // 현지 자정의 실제 시각
  const midnight = (wall: number) => {
    const guess = wall - startOffset * MIN_MS;
    return followsDevice ? wall - deviceOffsetMin(guess) * MIN_MS : guess;
  };

  const pieces: DayPiece[] = [];
  let realFrom = Date.parse(startTs);
  for (let date = startTs.slice(0, 10); dayMs(date) < endWall; date = addDaysStr(date, 1)) {
    const next = dayMs(addDaysStr(date, 1));
    const realTo = next < endWall ? midnight(next) : Date.parse(endTs);
    pieces.push({
      date,
      fromMs: Math.max(startWall, dayMs(date)),
      toMs: Math.min(endWall, next),
      ms: realTo - realFrom,
    });
    realFrom = realTo;
  }
  return pieces;
}
