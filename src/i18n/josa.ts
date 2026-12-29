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
