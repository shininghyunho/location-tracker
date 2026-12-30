import '../../db/testDb';
import { expect, it } from 'vitest';
import { getPlaceVisitDays } from './placeVisitDays';
import { insertPoint } from '../../db/points';
import { insertStay } from '../../db/stays';

const PLACE = { lat: 37.5, lng: 127 };

it('지금 머무는 중이라 아직 저장하지 않은 체류의 날짜도 그 장소의 방문일이다', async () => {
  // 7월 30일에 다녀간 장소
  await insertStay({
    start_ts: '2026-07-30T10:00:00+09:00',
    end_ts: '2026-07-30T11:00:00+09:00',
    ...PLACE,
    label: '헬스장',
    source: 'collector',
  });
  // 8월 2일에 다시 와서 20분째 머무는 중
  for (let m = 0; m <= 20; m++) {
    await insertPoint({
      ts: `2026-08-02T09:${String(m).padStart(2, '0')}:00+09:00`,
      ...PLACE,
      accuracy_m: 10,
      source: 'collector',
    });
  }

  expect(await getPlaceVisitDays('헬스장', '2026-08-01', '2026-09-01')).toEqual(['2026-08-02']);
  expect(await getPlaceVisitDays('도서관', '2026-08-01', '2026-09-01')).toEqual([]);
  expect(await getPlaceVisitDays('헬스장', '2026-07-01', '2026-08-01')).toEqual(['2026-07-30']);
});
