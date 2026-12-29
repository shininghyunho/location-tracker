import { testDb } from '../../db/testDb';
import { expect, it } from 'vitest';
import cases from '../../../testdata/stay-cases.json';
import { getDb } from '../../db/client';
import { findNearestLabel } from '../../db/labels';
import { insertPoint } from '../../db/points';
import type { NewStay } from '../../db/stay';
import { batchInsertStays, getAllStays } from '../../db/stays';
import { DEFAULT_STAY_PARAMS } from './stayParams';
import { recomputeStays } from './useDayTimeline';

// 위젯은 같은 계산을 Java로 한다(ADR-024). 여기서 만든 결과 파일을 PlaceTimelineTest.java가 읽어
// 자기 결과와 비교한다. 계산을 일부러 바꿨다면 `npx vitest run stayParity -u`로 결과 파일을 갱신하고 Java도 고친다
it('체류 계산 결과가 위젯과 공유하는 결과 파일과 같다', async () => {
  await getDb();
  const results = [];
  for (const c of cases) {
    testDb.raw.exec('DELETE FROM points; DELETE FROM stays');
    await batchInsertStays(c.stays as NewStay[]);
    for (const line of c.points) {
      const [ts, lat, lng, acc] = line.split(',');
      await insertPoint({
        ts,
        lat: Number(lat),
        lng: Number(lng),
        accuracy_m: acc === '' ? null : Number(acc),
        source: 'collector',
      });
    }

    const { ongoing, liveStayId } = await recomputeStays();
    const stays = await getAllStays();
    const live = stays.find((s) => s.id === liveStayId);
    const current = live
      ? { start: live.start_ts, end: live.end_ts, lat: live.lat, lng: live.lng, label: live.label }
      : ongoing && {
          start: ongoing.startTs,
          end: ongoing.endTs,
          lat: ongoing.lat,
          lng: ongoing.lng,
          label: await findNearestLabel(ongoing.lat, ongoing.lng),
        };
    results.push({
      name: c.name,
      stays: stays.map((s) => ({
        start: s.start_ts,
        end: s.end_ts,
        lat: s.lat,
        lng: s.lng,
        label: s.label,
      })),
      current,
    });
  }

  const json = JSON.stringify({ params: DEFAULT_STAY_PARAMS, results }, null, 1) + '\n';
  await expect(json).toMatchFileSnapshot('../../../testdata/stay-cases.expected.json');
});
