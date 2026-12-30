import { daysWithin, getVisitDaysByLabel } from '../../db/labels';
import { findNearestLabel } from '../stays/nearestLabel';
import { recomputeStays } from '../stays/recomputeStays';

// 방문 달력에 표시할 날. 지금 머무는 체류는 그 장소를 떠나기 전까지 저장하지 않으므로 따로 더한다
export async function getPlaceVisitDays(label: string, fromDate: string, toDate: string): Promise<string[]> {
  const { ongoing } = await recomputeStays();
  const days = await getVisitDaysByLabel(label, fromDate, toDate);
  if (!ongoing || (await findNearestLabel(ongoing.lat, ongoing.lng)) !== label) return days;
  return [...new Set([...days, ...daysWithin(ongoing.startTs, ongoing.endTs, fromDate, toDate)])];
}
