// 장소 이름 검색 매칭 — 공백·대소문자를 무시하고, 한글 초성만으로도 찾을 수 있게 한다

const HANGUL_FIRST = 0xac00; // '가'
const HANGUL_LAST = 0xd7a3; // '힣'
const PER_INITIAL = 21 * 28; // 초성 하나가 차지하는 음절 수 (중성 21 × 종성 28)
const INITIAL_FIRST = 0x1100; // 조합용 자모 초성 'ᄀ' — NFKC 정규화를 거치면 호환 자모(ㄱ)도 이 모양이 된다
const INITIAL_LAST = 0x1112; // 'ᄒ'

// NFKC로 전각 영문·호환 자모를 한 모양으로 모으고, 소문자로 바꾸고, 공백을 모두 뺀다
export function normalizeForSearch(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\u200b-\u200d\ufeff]+/g, '');
}

function initialOf(char: string): string | null {
  const code = char.codePointAt(0)!;
  if (code < HANGUL_FIRST || code > HANGUL_LAST) return null;
  return String.fromCodePoint(INITIAL_FIRST + Math.floor((code - HANGUL_FIRST) / PER_INITIAL));
}

function isInitial(char: string): boolean {
  const code = char.codePointAt(0)!;
  return code >= INITIAL_FIRST && code <= INITIAL_LAST;
}

// 부분 일치. 검색어의 초성 자모는 그 초성으로 시작하는 음절과도 맞는다
// (예: 'ㅈ'·'ㅈㅂ'·'집ㅂ' 모두 '집밥'을 찾는다). 그 밖의 글자는 정규화한 뒤 그대로 견준다
export function matchesPlaceName(name: string, query: string): boolean {
  const target = [...normalizeForSearch(name)];
  const needle = [...normalizeForSearch(query)];
  if (needle.length === 0) return true;
  if (needle.length > target.length) return false;
  for (let start = 0; start + needle.length <= target.length; start++) {
    const matched = needle.every((char, i) => {
      const at = target[start + i];
      return char === at || (isInitial(char) && initialOf(at) === char);
    });
    if (matched) return true;
  }
  return false;
}
