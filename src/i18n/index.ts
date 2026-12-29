import { useSyncExternalStore } from 'react';
import { readText, removeStored, writeText } from '../lib/storage';
import { formatters } from './formatters';
import type { Formatters } from './formatters';
import { ar } from './ar';
import { de } from './de';
import { en } from './en';
import { es } from './es';
import { fr } from './fr';
import { hi } from './hi';
import { id } from './id';
import { ja } from './ja';
import { ko } from './ko';
import type { Messages } from './ko';
import { pt } from './pt';
import { ru } from './ru';
import { zh } from './zh';
import { zhHK } from './zhHK';
import { zhTW } from './zhTW';

// 새 언어는 문구 파일을 만들어 여기에 한 줄 더하고, 안드로이드의 values-<언어>도 만든다(ADR-026).
// 국기와 국가 번호는 목록에서 언어를 찾기 쉽게 하는 표시다. 여러 나라가 쓰는 언어는 대표 나라 하나만 적는다
export const LANGUAGES = {
  ko: { name: '한국어', flag: '🇰🇷', dialCode: '+82', messages: ko },
  en: { name: 'English', flag: '🇺🇸', dialCode: '+1', messages: en },
  zh: { name: '中文（普通话）', flag: '🇨🇳', dialCode: '+86', messages: zh },
  'zh-HK': { name: '中文（廣東話）', flag: '🇭🇰', dialCode: '+852', messages: zhHK },
  'zh-TW': { name: '中文（台灣）', flag: '🇹🇼', dialCode: '+886', messages: zhTW },
  ja: { name: '日本語', flag: '🇯🇵', dialCode: '+81', messages: ja },
  es: { name: 'Español', flag: '🇪🇸', dialCode: '+34', messages: es },
  pt: { name: 'Português', flag: '🇧🇷', dialCode: '+55', messages: pt },
  fr: { name: 'Français', flag: '🇫🇷', dialCode: '+33', messages: fr },
  de: { name: 'Deutsch', flag: '🇩🇪', dialCode: '+49', messages: de },
  ru: { name: 'Русский', flag: '🇷🇺', dialCode: '+7', messages: ru },
  id: { name: 'Bahasa Indonesia', flag: '🇮🇩', dialCode: '+62', messages: id },
  hi: { name: 'हिन्दी', flag: '🇮🇳', dialCode: '+91', messages: hi },
  ar: { name: 'العربية', flag: '🇸🇦', dialCode: '+966', messages: ar },
} satisfies Record<string, { name: string; flag: string; dialCode: string; messages: Messages }>;

export type Language = keyof typeof LANGUAGES;
export type LanguageChoice = Language | 'system';

// 언어 설정의 이름. 읽을 수 없는 언어로 켜져도 찾을 수 있게 번역하지 않고 늘 영어로 쓴다
export const LANGUAGE_TITLE = 'Language';

const KEY = 'language';
const FALLBACK: Language = 'en';

// 지금 언어의 문구와 숫자·날짜 표기. 언어를 바꾸면 값이 바뀌므로 파일 맨 위의 상수에 담아 두지 말고 쓸 때 읽는다
export let t: Messages = ko;
export let fmt: Formatters = formatters('ko');

let current: Language = 'ko';
const listeners = new Set<() => void>();

const isLanguage = (code: string): code is Language => Object.hasOwn(LANGUAGES, code);

// 'en-US'처럼 지역이 붙어도 언어만 본다. 중국어는 글자로 나눠, 간체는 zh, 번체는 홍콩·마카오면 zh-HK,
// 나머지는 zh-TW를 쓴다. 안드로이드가 values-zh 폴더들을 고르는 기준과 같아야 앱과 위젯의 언어가 같다
function matchLanguage(tag: string): Language | undefined {
  const code = tag.toLowerCase().split('-')[0];
  if (code !== 'zh') return isLanguage(code) ? code : undefined;
  const { script, region } = new Intl.Locale(tag).maximize();
  if (script !== 'Hant') return 'zh';
  return region === 'HK' || region === 'MO' ? 'zh-HK' : 'zh-TW';
}

// 폰이 원하는 언어를 앞에서부터 보고 처음으로 지원하는 것을 고른다
export function pickLanguage(preferred: readonly string[]): Language {
  return preferred.map(matchLanguage).find((code) => code !== undefined) ?? FALLBACK;
}

export function getLanguageChoice(): LanguageChoice {
  const saved = readText(KEY);
  return saved !== null && isLanguage(saved) ? saved : 'system';
}

// 오른쪽에서 왼쪽으로 쓰는 언어인지. 화면 배치는 브라우저가 뒤집고, 스와이프와 그림 좌표만 직접 뒤집는다
export const isRtl = () => current === 'ar';

export function applyLanguage(): void {
  const choice = getLanguageChoice();
  current = choice === 'system' ? pickLanguage(navigator.languages) : choice;
  t = LANGUAGES[current].messages;
  fmt = formatters(current);
  document.documentElement.lang = current;
  document.documentElement.dir = isRtl() ? 'rtl' : 'ltr';
  document.title = t.appName;
  listeners.forEach((l) => l());
}

export function setLanguageChoice(choice: LanguageChoice): void {
  if (choice === 'system') removeStored(KEY);
  else writeText(KEY, choice);
  applyLanguage();
}

// 최상위 컴포넌트(App)가 구독해, 언어가 바뀌면 화면 전체를 다시 그린다
export function useLanguage(): Language {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}
