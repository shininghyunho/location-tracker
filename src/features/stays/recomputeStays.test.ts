import { testDb } from '../../db/testDb';
import { describe, expect, it } from 'vitest';
import { recomputeStays } from './recomputeStays';
import { insertPoint } from '../../db/points';
import { getAllStays, insertStay } from '../../db/stays';

const HOME = { lat: 37.4048, lng: 126.6789 };

// 실제 버그 재현: 이미 확정 저장된 본가 체류(23:40~00:15) 뒤 밤샘 블랙아웃,
// 아침에 같은 장소에서 다시 점이 잡힌다. 증분 판정이 이걸 이어붙여야 한다.
describe('recomputeStays — 저장된 체류를 블랙아웃 너머로 이어붙인다', () => {
  it('공백 뒤 같은 장소 재수집이면 새 체류를 만들지 않고 직전 체류 end_ts를 연장한다', async () => {
    await insertStay({
      start_ts: '2026-07-18T23:40:35+09:00',
      end_ts: '2026-07-19T00:15:26+09:00',
      lat: HOME.lat,
      lng: HOME.lng,
      label: '본가',
      source: 'collector',
    });
    for (const ts of [
      '2026-07-19T08:00:29+09:00',
      '2026-07-19T09:12:36+09:00',
      '2026-07-19T09:21:02+09:00',
      '2026-07-19T09:22:47+09:00',
    ]) {
      await insertPoint({ ts, lat: HOME.lat, lng: HOME.lng, accuracy_m: 15, source: 'collector' });
    }

    const { ongoing, liveStayId } = await recomputeStays();

    const stays = await getAllStays();
    // 같은 장소 하나의 체류로 유지 — 병렬 본가 체류가 생기면 안 된다
    expect(stays).toHaveLength(1);
    expect(stays[0].label).toBe('본가');
    expect(stays[0].end_ts).toBe('2026-07-19T09:22:47+09:00');
    // 저장된 체류로 흡수됐으니 진행중 체류를 따로 보고하지 않고(중복 방지),
    // 대신 그 체류 id를 '진행 중'으로 표시하도록 넘긴다
    expect(ongoing).toBeNull();
    expect(liveStayId).toBe(stays[0].id);
  });
});

describe('recomputeStays — 나갔다 돌아오면 이전 체류에 잇지 않는다', () => {
  const PLACE = { lat: 37.5, lng: 127 };
  const AWAY_LAT = 37.6;
  // 08:00에서 minute분 지난 시각
  const at = (minute: number) =>
    `2026-08-01T${String(8 + Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}:00+09:00`;

  // 08:00에 끝난 체류 뒤에 3분 더 머물고, 15분 동안 계속 이동한 뒤, 돌아와 returnedMin분 머문다
  async function goOutAndReturn(returnedMin: number) {
    testDb.raw.exec('DELETE FROM stays; DELETE FROM points;');
    await insertStay({
      start_ts: '2026-08-01T07:00:00+09:00',
      end_ts: at(0),
      ...PLACE,
      label: '집',
      source: 'collector',
    });
    for (let m = 1; m <= 18 + returnedMin; m++) {
      const away = m > 3 && m <= 18;
      await insertPoint({
        ts: at(m),
        lat: away ? AWAY_LAT + m * 0.01 : PLACE.lat,
        lng: PLACE.lng,
        accuracy_m: 10,
        source: 'collector',
      });
    }
    return recomputeStays();
  }

  it('돌아온 지 10분이 안 됐으면 이전 체류는 나가기 직전에 끝난다', async () => {
    const result = await goOutAndReturn(5);

    expect(result).toEqual({ ongoing: null, liveStayId: null });
    const stays = await getAllStays();
    expect(stays.map((s) => s.end_ts)).toEqual([at(3)]);
  });

  it('돌아와 10분 넘게 머물면 별도의 진행 중 체류가 된다', async () => {
    const { ongoing, liveStayId } = await goOutAndReturn(15);

    expect(liveStayId).toBeNull();
    // 이동 좌표부터 5분씩 끊는 이탈 유예 때문에, 새 체류는 귀가 첫 좌표(19분)가 아니라 21분에 시작한다
    expect(ongoing?.startTs).toBe(at(21));
    const stays = await getAllStays();
    expect(stays.map((s) => s.end_ts)).toEqual([at(3)]);
  });
});
