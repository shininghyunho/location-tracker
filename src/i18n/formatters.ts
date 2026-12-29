// 숫자·날짜 이름·단수 복수 표기. 언어별 규칙은 브라우저에 들어 있는 Intl을 쓴다
type PluralForms = { other: string } & Partial<Record<Intl.LDMLPluralRule, string>>;

export type Formatters = ReturnType<typeof formatters>;

export function formatters(locale: string) {
  const number = (min: number, max: number) => {
    const format = new Intl.NumberFormat(locale, {
      minimumFractionDigits: min,
      maximumFractionDigits: max,
    });
    return (v: number) => format.format(v);
  };
  const date = (options: Intl.DateTimeFormatOptions) => {
    const format = new Intl.DateTimeFormat(locale, options);
    return (d: Date) => format.format(d);
  };
  const plurals = new Intl.PluralRules(locale);
  const max1 = number(0, 1);
  return {
    int: number(0, 0),
    fixed1: number(1, 1), // 3 → 3.0
    max1, // 3 → 3, 3.25 → 3.3
    // 수에 맞는 단어를 붙인다: 1 day, 2 days. 러시아어·아랍어는 forms에 few·many 등을 더 적는다
    count: (n: number, forms: PluralForms) => `${max1(n)} ${forms[plurals.select(n)] ?? forms.other}`,
    weekday: date({ weekday: 'short' }),
    weekdayLong: date({ weekday: 'long' }),
    monthDay: date({ month: 'short', day: 'numeric' }),
    monthName: date({ month: 'short' }),
  };
}
