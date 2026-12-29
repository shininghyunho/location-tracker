import { existsSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fmtDateWithDay, fmtDuration, fmtMonthDay, weekdaysFromMon } from '../lib/date';
import { periodLabel } from '../features/stats/period';
import { formatters } from './formatters';
import { applyLanguage, getLanguageChoice, LANGUAGES, pickLanguage, setLanguageChoice, t } from './index';
import { ko } from './ko';

let store: Map<string, string>;
let phone: string[];

beforeEach(() => {
  store = new Map();
  phone = ['ko-KR'];
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
  });
  vi.stubGlobal('navigator', {
    get languages() {
      return phone;
    },
  });
  vi.stubGlobal('document', { documentElement: {}, title: '' });
});
afterEach(() => {
  store.clear();
  phone = ['ko-KR'];
  applyLanguage();
  vi.unstubAllGlobals();
});

describe('언어 고르기', () => {
  it('폰이 원하는 순서에서 처음으로 지원하는 언어를 고르고, 없으면 영어로 보여준다', () => {
    expect(pickLanguage(['ko-KR', 'en-US'])).toBe('ko');
    expect(pickLanguage(['fi-FI', 'ko'])).toBe('ko');
    expect(pickLanguage(['fi-FI'])).toBe('en');
    expect(pickLanguage([])).toBe('en');
    expect(pickLanguage(['pt-PT'])).toBe('pt');
    // 객체에 원래 있는 이름을 언어로 착각하지 않는다
    expect(pickLanguage(['constructor'])).toBe('en');
  });

  it('중국어는 간체와 번체로 나눠 고른다', () => {
    expect(['zh', 'zh-CN', 'zh-Hans-SG', 'zh-Hans-HK'].map((tag) => pickLanguage([tag]))).toEqual(
      Array(4).fill('zh'),
    );
    expect(['zh-HK', 'zh-Hant-HK', 'zh-MO', 'zh-TW'].map((tag) => pickLanguage([tag]))).toEqual(
      Array(4).fill('zh-HK'),
    );
  });

  it('직접 고른 언어가 폰의 언어보다 먼저이고, 시스템 설정으로 되돌릴 수 있다', () => {
    setLanguageChoice('en');
    expect(t.settings.title).toBe('Settings');
    expect(document.documentElement.lang).toBe('en');
    setLanguageChoice('system');
    expect(t.settings.title).toBe('설정');
    expect(store.size).toBe(0);
  });

  it('저장된 값이 모르는 언어면 폰의 언어를 따른다', () => {
    store.set('language', 'xx');
    expect(getLanguageChoice()).toBe('system');
  });
});

describe('가져오기 안내', () => {
  it.each(Object.entries(LANGUAGES))('%s: 단계마다 설명과 실제 사진이 있다', (_, { messages }) => {
    const { images, captions } = messages.import;
    expect(images).toHaveLength(captions.length);
    expect(images.filter((name) => !existsSync(`public/guide/${name}`))).toEqual([]);
  });
});

describe('날짜와 숫자', () => {
  it('언어에 맞는 순서와 단위로 쓴다', () => {
    applyLanguage();
    expect(fmtDateWithDay('2026-07-05')).toBe('2026-07-05(일요일)');
    expect(fmtMonthDay('2026-07-05')).toBe('7월 5일');
    expect(weekdaysFromMon()).toEqual(['월', '화', '수', '목', '금', '토', '일']);
    expect(periodLabel('week', '2026-07-06')).toBe('2026-07-06 ~ 07-12');
    expect(periodLabel('year', '2026-01-01')).toBe('2026년');

    setLanguageChoice('en');
    expect(fmtDateWithDay('2026-07-05')).toBe('Sun, Jul 5, 2026');
    expect(weekdaysFromMon()[0]).toBe('Mon');
    expect(fmtDuration(90 * 60_000)).toBe('1h 30m');
    expect(periodLabel('week', '2026-07-06')).toBe('Jul 6 – Jul 12, 2026');
    // 해를 넘기는 주는 뒤에 붙는 연도가 끝나는 날의 연도다
    expect(periodLabel('week', '2026-12-28')).toBe('Dec 28 – Jan 3, 2027');
    expect(periodLabel('month', '2026-07-01')).toBe('Jul 2026');
  });

  it('수에 맞는 단어를 고른다', () => {
    const { count } = formatters('en');
    expect(count(1, { one: 'day', other: 'days' })).toBe('1 day');
    expect(count(1.5, { one: 'day', other: 'days' })).toBe('1.5 days');
    // 러시아어는 1, 2~4, 5 이상의 단어가 모두 다르다
    const ru = formatters('ru').count;
    const forms = { one: 'день', few: 'дня', other: 'дней' };
    expect([1, 3, 5].map((n) => ru(n, forms))).toEqual(['1 день', '3 дня', '5 дней']);
    // 4.96은 5로 보이므로 단어도 5에 맞춘다
    expect(ru(4.96, { ...forms, many: 'дней', other: 'дня' })).toBe('5 дней');
  });
});

// 문구를 모두 펼친다. 함수는 이름만 남긴다
function leaves(value: unknown, path = ''): [string, unknown][] {
  if (value !== null && typeof value === 'object') {
    return Object.entries(value).flatMap(([k, v]) => leaves(v, `${path}.${k}`));
  }
  return [[path, value]];
}

// 문구의 모양은 타입이 검사한다. 여기서는 타입이 잡지 못하는 것만 본다
describe.each(Object.entries(LANGUAGES))('%s 문구', (code, { messages }) => {
  it('빈 문구가 없고, 목록의 개수가 한국어와 같다', () => {
    expect(leaves(messages).filter(([, v]) => v === '').map(([path]) => path)).toEqual([]);
    expect(messages.import.captions).toHaveLength(ko.import.captions.length);
    expect(messages.permission.uses).toHaveLength(ko.permission.uses.length);
    expect(messages.about.sends).toHaveLength(ko.about.sends.length);
  });

  it.skipIf(code === 'ko')('번역하지 않은 한글이 없다', () => {
    const text = leaves(messages).map(([path, v]) => `${path}: ${String(v)}`);
    expect(text.filter((line) => /[가-힣]/.test(line))).toEqual([]);
  });
});

// 안드로이드의 기본 문구(values)는 영어다. 폴더 이름의 언어 표기가 앱과 다른 것만 적는다
const ANDROID_DIR: Record<string, string> = { id: 'in', 'zh-HK': 'zh-rHK' };
it.each(Object.keys(LANGUAGES).filter((code) => code !== 'en'))(
  '안드로이드 문구도 %s에 빠짐없이 있다',
  (code) => {
    const names = (dir: string) =>
      [
        ...readFileSync(`android/app/src/main/res/${dir}/strings.xml`, 'utf8').matchAll(
          /<string name="(\w+)">/g,
        ),
      ].map((m) => m[1]);
    expect(names(`values-${ANDROID_DIR[code] ?? code}`)).toEqual(names('values'));
  },
);
