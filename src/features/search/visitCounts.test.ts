import { describe, expect, it } from 'vitest';
import { countVisits } from './visitCounts';
import type { Stay } from '../../db/stays';

let seq = 0;
function stay(start: string, end: string, label: string | null): Stay {
  return {
    id: ++seq,
    start_ts: `2026-07-13T${start}:00+09:00`,
    end_ts: `2026-07-13T${end}:00+09:00`,
    lat: 37.4,
    lng: 126.6,
    label,
    source: 'collector',
    deleted: 0,
  };
}

describe('countVisits', () => {
  it('정확히 10분 비운 것은 같은 방문이다', () => {
    const stays = [stay('09:00', '10:00', '집'), stay('10:10', '11:00', '집')];
    expect(countVisits(stays)).toEqual([{ label: '집', visits: 1 }]);
  });

  it('10분 넘게 비우면 새 방문이다', () => {
    const stays = [stay('09:00', '10:00', '집'), stay('10:11', '11:00', '집')];
    expect(countVisits(stays)).toEqual([{ label: '집', visits: 2 }]);
  });

  it.each(['편의점', null])('10분 안에 돌아와도 사이에 다른 곳(%s)에 머물렀으면 새 방문이다', (between) => {
    const stays = [
      stay('09:00', '10:00', '집'),
      stay('10:02', '10:07', between),
      stay('10:09', '11:00', '집'),
    ];
    expect(countVisits(stays)[0]).toEqual({ label: '집', visits: 2 });
  });

  it('많이 간 순서, 같으면 이름 순서이고 이름 없는 체류는 뺀다', () => {
    const stays = [
      stay('08:00', '08:30', '회사'),
      stay('09:00', '09:30', '카페'),
      stay('10:00', '10:30', null),
      stay('11:00', '11:30', '집'),
      stay('12:00', '12:30', '회사'),
    ];
    expect(countVisits(stays)).toEqual([
      { label: '회사', visits: 2 },
      { label: '집', visits: 1 },
      { label: '카페', visits: 1 },
    ]);
  });

  it('체류가 없으면 빈 목록이다', () => {
    expect(countVisits([])).toEqual([]);
  });
});
