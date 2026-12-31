import { getDb } from '../../db/client';
import { batchInsertPoints, getPointsByDate } from '../../db/points';
import { batchInsertStays, getStaysByRange } from '../../db/stays';
import { periodRange } from '../../features/stats/period';
import { computeYearStats } from '../../features/stats/computeYearStats';
import { recomputeStays } from '../../features/stays/recomputeStays';
import { benchDates, benchPoints, benchStays } from './data';
import { repeat, time } from './summary';

async function exec(sql: string): Promise<void> {
  await (await getDb()).execute(sql);
}

// 좌표를 새로 저장하고 체류를 넣는다. 반환값의 시간은 batchInsertPoints만 잰 것이다
export async function loadData(count: number, endDate: string): Promise<number> {
  await exec('DELETE FROM points; DELETE FROM stays;');
  let ms = 0;
  for (const batch of benchPoints(count, endDate)) ms += await time(() => batchInsertPoints(batch));
  await batchInsertStays(benchStays(count, endDate));
  return ms;
}

export async function measureQueries(count: number, endDate: string) {
  const dates = benchDates(count, endDate);

  // 첫날은 좌표가 하루치보다 적을 수 있어 빼고, 전체 기간에서 고르게 고른다
  const pointsByDate = await repeat(30, (i) => getPointsByDate(dates[1 + Math.floor((i * (dates.length - 1)) / 30)]));

  const year = Number(endDate.slice(0, 4));
  const range = (y: number) => {
    const { fromDate, toDate } = periodRange('year', `${y}-01-01`);
    return getStaysByRange(fromDate, toDate);
  };
  const [stays, prevStays] = [await range(year), await range(year - 1)];
  const yearStats = await repeat(30, () => computeYearStats(stays, prevStays, year, endDate));

  // 이어서: 마지막 날의 체류만 없는 상태. 잴 때마다 같은 상태로 되돌린다
  const rewind = `DELETE FROM stays WHERE substr(start_ts, 1, 10) >= '${endDate}';`;
  await exec(rewind);
  const db = await getDb();
  const { maxId, endTs } = (
    await db.query('SELECT id AS maxId, end_ts AS endTs FROM stays ORDER BY julianday(end_ts) DESC LIMIT 1')
  ).values![0];
  const incremental = await repeat(30, () => recomputeStays(), () =>
    exec(`DELETE FROM stays WHERE id > ${maxId}; UPDATE stays SET end_ts = '${endTs}' WHERE id = ${maxId};`),
  );

  // 처음부터: 체류가 하나도 없는 상태
  await exec('DELETE FROM stays;');
  const full = await repeat(5, () => recomputeStays(), () => exec('DELETE FROM stays;'));
  await batchInsertStays(benchStays(count, endDate));

  return { pointsByDate, incremental, full, yearStats };
}
