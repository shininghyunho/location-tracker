import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getCollectorPointsAfter, getPointsByDate } from '../../db/points';
import type { Point } from '../../db/points';
import { findNearestLabel } from '../../db/labels';
import {
  getCollectorStayByStart,
  getLastCollectorStay,
  getStaysByDate,
  insertStay,
  updateStayEnd,
} from '../../db/stays';
import type { NewStay, Stay } from '../../db/stays';
import { detectStays } from './detectStays';
import type { StayDraft } from './detectStays';
import { DEFAULT_STAY_PARAMS } from './stayParams';
import { haversineM } from '../../lib/geo';
import { matchOffset } from '../../lib/localTime';
import { addDaysStr, todayStr } from '../../lib/date';
import { TIMELINE } from '../../lib/queryKeys';

// 정지 중 수집 블랙아웃 이어붙이기 판정: 새 클러스터가 직전 체류와 같은 장소이고
// 공백이 한도 이내면 "계속 머문 것"이다. 그동안 이동했다면 모션 감지로 점이 남았을 것.
function continuesStay(prev: Stay, next: StayDraft): boolean {
  const samePlace = haversineM(prev.lat, prev.lng, next.lat, next.lng) <= DEFAULT_STAY_PARAMS.radiusM;
  const gap = Date.parse(next.startTs) - Date.parse(prev.end_ts);
  return samePlace && gap >= 0 && gap <= DEFAULT_STAY_PARAMS.bridgeMaxGapMs;
}

export interface RecomputeResult {
  ongoing: StayDraft | null;
  // 진행 중 클러스터를 저장 체류로 흡수(이어붙이기)했을 때 그 체류의 id.
  // 화면은 이 체류를 '진행 중'으로 표시한다(별도 ongoing 카드 대신).
  liveStayId: number | null;
}

// F2 증분 처리: 마지막 확정 stay 이후의 points만 다시 판정한다.
// 확정(클러스터를 벗어난) stay만 저장하고, 진행 중 클러스터는 반환만 한다 —
// 다음 실행 때 같은 구간을 다시 판정해도 결과가 같아 멱등이다.
//
// 백로그가 십만 건대로 밀려오면 한 번에 읽는 것만으로 메모리가 터지므로 pageSize씩 나눠 판정한다.
// 동시에 두 번 돌면 같은 체류를 두 번 저장하려다 유니크 제약에 걸려서, 호출을 줄 세운다.
let queue: Promise<unknown> = Promise.resolve();
function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const run = queue.then(job);
  queue = run.catch(() => {});
  return run;
}

export function recomputeStays(pageSize = 5000): Promise<RecomputeResult> {
  return enqueue(() => recomputeAll(pageSize));
}

// 진행 중 체류를 지금 확정한다. 화면의 진행 중 카드는 최대 30초 전 결과라서,
// 차례를 기다리는 사이 재계산이나 앞선 누름이 이미 저장했으면 그 체류를 돌려준다
export function saveOngoing(ongoing: StayDraft): Promise<Stay> {
  return enqueue(async () => {
    const saved = await getCollectorStayByStart(ongoing.startTs);
    if (saved) return saved;
    const stay = await toNewStay(ongoing);
    return { ...stay, id: await insertStay(stay), deleted: 0 };
  });
}

async function toNewStay(s: StayDraft): Promise<NewStay> {
  return {
    start_ts: s.startTs,
    end_ts: s.endTs,
    lat: s.lat,
    lng: s.lng,
    label: await findNearestLabel(s.lat, s.lng),
    source: 'collector',
  };
}

async function recomputeAll(pageSize: number): Promise<RecomputeResult> {
  let limit = pageSize;
  for (;;) {
    const lastStay = await getLastCollectorStay();
    const points = await getCollectorPointsAfter(lastStay?.end_ts ?? null, limit);
    if (points.length < limit) return settlePage(lastStay, points);
    // 뒤에 점이 더 있다 — 확정분만 저장해 커서를 옮긴다. 확정분이 없으면(한곳에 오래 머묾) 더 넓게 읽는다
    const { finalized } = detectStays(points);
    if (finalized.length > 0) {
      await saveFinalized(lastStay, finalized);
      limit = pageSize;
    } else {
      limit *= 2;
    }
  }
}

// 블랙아웃 이어붙이기: 시간상 첫 새 클러스터가 직전 저장 체류와 같은 장소면(정지 공백)
// 별도 체류를 만들지 않고 그 체류의 끝을 늘린다. 지운 체류엔 잇지 않는다. 이어붙였으면 true.
async function saveFinalized(
  lastStay: Stay | null,
  finalized: StayDraft[],
  ongoing: StayDraft | null = null,
): Promise<boolean> {
  const first = finalized[0] ?? ongoing;
  const bridged = lastStay != null && !lastStay.deleted && first != null && continuesStay(lastStay, first);
  if (bridged) await updateStayEnd(lastStay!.id, matchOffset(first!.endTs, lastStay!.end_ts));

  // 이어붙인 클러스터가 확정분이었다면 그 하나만 건너뛰고 나머지를 저장한다
  const toInsert = bridged && finalized.length > 0 ? finalized.slice(1) : finalized;
  for (const s of toInsert) await insertStay(await toNewStay(s));
  return bridged;
}

// 위젯도 같은 계산을 한다(PlaceTimeline.java, ADR-024). 바꾸면 stayParity.test.ts가 알려 준다
async function settlePage(lastStay: Stay | null, points: Point[]): Promise<RecomputeResult> {
  const { finalized, ongoing } = detectStays(points);
  // 커서(lastStay.end_ts)는 이어붙인 뒤의 끝으로 봐야 한다 — 옛 끝으로 재면 앱을 16시간 넘게 안 연 뒤
  // 같은 체류가 저장 카드와 진행 중 카드로 두 번 뜬다
  const bridged = await saveFinalized(lastStay, finalized, ongoing);

  // 진행 중 판정: 새 확정 체류가 안 생겼고(=아직 안 떠남) 직전 저장 체류가 안 지워졌으며
  // 최신 점이 그 체류 반경 안이면 "지금 거기 머무는 중"이다. 방금 이어붙여 커서가 최신이라
  // 남은 점이 minDuration 미달로 ongoing 클러스터가 안 잡히는 짧은 꼬리에도 견고하다.
  // 라이브면 체류 끝을 최신 점까지 늘려 카드의 경과 시간이 흐르게 한다.
  let liveStayId: number | null = null;
  if (lastStay != null && !lastStay.deleted && finalized.length === 0) {
    const latest = points.at(-1); // post-cursor 최신 점(정렬 오름차순), 없으면 이번 주기 신규 없음
    const endTs = bridged ? ongoing!.endTs : lastStay.end_ts;
    const latestIsHere =
      latest != null &&
      haversineM(lastStay.lat, lastStay.lng, latest.lat, latest.lng) <= DEFAULT_STAY_PARAMS.radiusM &&
      Date.parse(latest.ts) - Date.parse(endTs) <= DEFAULT_STAY_PARAMS.bridgeMaxGapMs;
    // 이어붙인 진행 중 클러스터는 최신 점이 잠깐(graceMs 미만) 벗어났어도 아직 머무는 중이다
    if (bridged || latest == null || latestIsHere) {
      liveStayId = lastStay.id;
      if (latestIsHere && Date.parse(latest.ts) > Date.parse(endTs)) {
        await updateStayEnd(lastStay.id, matchOffset(latest.ts, lastStay.end_ts));
      }
    }
  }

  // 진행 중을 저장 체류로 흡수했으면 ongoing 카드는 안 띄운다(중복 방지) — liveStayId로 대체 표시
  return {
    ongoing: liveStayId != null ? null : ongoing,
    liveStayId,
  };
}

export interface DayTimeline {
  stays: Stay[];
  points: Point[];
  ongoing: StayDraft | null;
  liveStayId: number | null;
}

// 보고 있는 날짜의 앞뒤로 미리 읽어 둘 날. 가까운 날부터 읽는다
const PREFETCH_OFFSETS = [-1, 1, -2, 2];

async function readDay(date: string, live: RecomputeResult): Promise<DayTimeline> {
  const [stays, points] = await Promise.all([getStaysByDate(date), getPointsByDate(date)]);
  return { stays, points, ongoing: live.ongoing, liveStayId: live.liveStayId };
}

export function useDayTimeline(date: string) {
  const queryClient = useQueryClient();
  const query = useQuery<DayTimeline>({
    queryKey: [TIMELINE, date],
    queryFn: async () => readDay(date, await recomputeStays()),
    refetchInterval: 30_000,
  });

  // 앞뒤 날짜를 미리 읽어, 날짜를 넘겼을 때 빈 화면 없이 바로 보여준다.
  // 체류 재계산은 방금 끝났으므로 그 결과를 그대로 쓴다. 넘어간 날짜는 useQuery가 다시 읽어 최신으로 맞춘다.
  // staleTime이 무한이라 이미 읽은 날은 건너뛰고, 없거나 invalidate된 날만 읽는다
  const { data, dataUpdatedAt } = query;
  useEffect(() => {
    if (!data) return;
    const today = todayStr();
    for (const offset of PREFETCH_OFFSETS) {
      const day = addDaysStr(date, offset);
      if (day > today) continue;
      void queryClient.prefetchQuery({
        queryKey: [TIMELINE, day],
        queryFn: () => readDay(day, data),
        staleTime: Infinity,
      });
    }
  }, [queryClient, date, data, dataUpdatedAt]);

  return query;
}
