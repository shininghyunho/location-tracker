import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getPointsByDate } from '../../db/points';
import type { Point } from '../../db/points';
import { getStaysByDate } from '../../db/stays';
import type { Stay } from '../../db/stays';
import type { StayDraft } from './detectStays';
import { recomputeStays } from './recomputeStays';
import type { RecomputeResult } from './recomputeStays';
import { addDaysStr, todayStr } from '../../lib/date';
import { TIMELINE } from '../../lib/queryKeys';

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
