import type { YearStatsResult } from './computeYearStats';

const BUSY_MONTH_RATIO = 2; // 나머지 달 평균의 몇 배 이상이어야 문장으로 알릴지
const MIN_CHANGE_PCT = 10; // 작년과 이보다 적게 다르면 '비슷'으로 본다

export interface TextPart {
  text: string;
  bold?: boolean;
}

const DIGITS = '영일이삼사오육칠팔구';

// 이름의 마지막 글자 받침에 맞는 조사. '집(행복빌리지)'처럼 괄호로 끝나면 괄호 안 글자로 판단한다
export function josa(word: string, kind: '은는' | '으로'): string {
  const last = word.replace(/[^가-힣0-9A-Za-z]/g, '').slice(-1);
  const ch = /[0-9]/.test(last) ? DIGITS[Number(last)] : last;
  if (!/[가-힣]/.test(ch)) return kind === '은는' ? '은(는)' : '(으)로';
  const final = (ch.charCodeAt(0) - 0xac00) % 28; // 0=받침 없음, 8=ㄹ
  if (kind === '은는') return final === 0 ? '는' : '은';
  return final === 0 || final === 8 ? '로' : '으로';
}

export function fmtMonthDay(dateStr: string): string {
  return `${Number(dateStr.slice(5, 7))}월 ${Number(dateStr.slice(8, 10))}일`;
}

export function changePct({ prev, cur }: { prev: number; cur: number }): number | null {
  return prev > 0 ? Math.round((cur / prev - 1) * 100) : null;
}

const changeWord = (pct: number) => `${Math.abs(pct)}% ${pct > 0 ? '늘었' : '줄었'}`;

export function yearSummary(stats: YearStatsResult): TextPart[][] {
  const lines: TextPart[][] = [];
  const { halfTop, gone, monthlyM, compare } = stats;
  const movedTop = halfTop && halfTop.first !== halfTop.second ? halfTop : null;

  if (movedTop) {
    lines.push([
      { text: '하반기에 가장 오래 머문 곳이 ' },
      {
        text: `${movedTop.first}에서 ${movedTop.second}${josa(movedTop.second, '으로')}`,
        bold: true,
      },
      { text: ' 바뀌었습니다.' },
    ]);
  }

  // 바로 위 문장에서 말한 장소를 되풀이하지 않는다
  const left = gone.find((g) => g.key !== movedTop?.first);
  if (left) {
    lines.push([
      { text: `${left.key}${josa(left.key, '은는')} ${left.visitCount}번 갔지만 ` },
      { text: `${fmtMonthDay(left.lastDate)} 이후로는 가지 않았습니다.`, bold: true },
    ]);
  }

  const active = monthlyM.filter((m) => m > 0);
  const maxM = Math.max(...monthlyM);
  if (active.length >= 3) {
    const othersAvg = (active.reduce((a, b) => a + b, 0) - maxM) / (active.length - 1);
    const ratio = maxM / othersAvg;
    if (ratio >= BUSY_MONTH_RATIO) {
      lines.push([
        { text: '가장 많이 이동한 달은 ' },
        {
          text: `${monthlyM.indexOf(maxM) + 1}월, ${Math.round(maxM / 1000).toLocaleString()}km`,
          bold: true,
        },
        { text: `입니다. 나머지 달 평균의 ${Number(ratio.toFixed(1))}배입니다.` },
      ]);
    }
  }

  if (compare) {
    const moves = changePct(compare.movesPerDay);
    const dist = changePct(compare.distancePerDayM);
    if (moves !== null && dist !== null) {
      const movesBig = Math.abs(moves) >= MIN_CHANGE_PCT;
      const distBig = Math.abs(dist) >= MIN_CHANGE_PCT;
      if (movesBig || distBig) {
        lines.push([
          { text: '전년보다 하루 이동 횟수는 ' },
          movesBig ? { text: `${changeWord(moves)}고`, bold: true } : { text: '비슷하고' },
          { text: ', 하루 이동 거리는 ' },
          distBig ? { text: `${changeWord(dist)}습니다.`, bold: true } : { text: '비슷합니다.' },
        ]);
      }
    }
  }
  return lines;
}
