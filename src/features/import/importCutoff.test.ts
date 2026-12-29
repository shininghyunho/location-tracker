import '../../db/testDb';
import { expect, it } from 'vitest';
import { getImportCutoff } from './importTimeline';
import { insertPoint } from '../../db/points';
import { insertStay } from '../../db/stays';

it('오래된 수집 좌표가 지워져도 가져오기 기준 시각은 첫 수집 체류에 머문다', async () => {
  expect(await getImportCutoff()).toBeNull();
  await insertPoint({ ts: '2026-09-01T09:00:00.000+09:00', lat: 37, lng: 127, accuracy_m: 10, source: 'collector' });
  expect(await getImportCutoff()).toBe('2026-09-01T09:00:00.000+09:00');
  await insertStay({
    start_ts: '2026-07-18T09:00:00.000+09:00', end_ts: '2026-07-18T10:00:00.000+09:00',
    lat: 37, lng: 127, label: null, source: 'collector',
  });
  expect(await getImportCutoff()).toBe('2026-07-18T09:00:00.000+09:00');
});
