// 일부만 굵게 쓰는 문장. 화면에는 components/RichText가 그린다
export interface TextPart {
  text: string;
  bold?: boolean;
  tone?: 'blue' | 'green'; // 굵은 글자의 색. 없으면 그리는 쪽의 기본색
}

export const b = (text: string, tone?: TextPart['tone']): TextPart =>
  tone ? { text, bold: true, tone } : { text, bold: true };

export const parts = (...items: (string | TextPart)[]): TextPart[] =>
  items.map((item) => (typeof item === 'string' ? { text: item } : item));
