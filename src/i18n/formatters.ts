// 숫자·날짜 이름·단수 복수 표기. 언어별 규칙은 브라우저에 들어 있는 Intl을 쓴다
type PluralForms = { other: string } & Partial<Record<Intl.LDMLPluralRule, string>>;

// 날짜 줄임말(5 de jul., 5 июл.)이 이미 마침표로 끝나면 마침표를 더 찍지 않는다
export const endSentence = (text: string) => (text.endsWith('.') ? text : `${text}.`);

export type Formatters = ReturnType<typeof formatters>;

export function formatters(locale: string) {
  const number = (min: number, max: number) => {
    const format = new Intl.NumberFormat(locale, {
      minimumFractionDigits: min,
      maximumFractionDigits: max,
      numberingSystem: 'latn', // 아랍어도 문구에 직접 넣는 숫자(시각, 횟수)와 같은 0~9로 쓴다
    });
    return (v: number) => format.format(v);
  };
  const date = (options: Intl.DateTimeFormatOptions) => {
    const format = new Intl.DateTimeFormat(locale, { numberingSystem: 'latn', ...options });
    return (d: Date) => format.format(d);
  };
  const weekday = date({ weekday: 'short' });
  const plurals = new Intl.PluralRules(locale, { maximumFractionDigits: 1 }); // max1이 보여주는 숫자와 같게 반올림한다
  const max1 = number(0, 1);
  return {
    int: number(0, 0),
    fixed1: number(1, 1), // 3 → 3.0
    max1, // 3 → 3, 3.25 → 3.3
    // 수에 맞는 단어를 붙인다: 1 day, 2 days. 러시아어·아랍어는 forms에 few·many 등을 더 적는다
    count: (n: number, forms: PluralForms) => `${max1(n)} ${forms[plurals.select(n)] ?? forms.other}`,
    weekday: (d: Date) => weekday(d).replace(/\.$/, ''), // 좁은 칸에 쓰므로 줄임말의 마침표(dom., sam.)를 뺀다
    weekdayLong: date({ weekday: 'long' }),
    monthDay: date({ month: 'short', day: 'numeric' }),
    monthName: date({ month: 'short' }),
  };
}
