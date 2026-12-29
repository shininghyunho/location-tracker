import type { TextPart } from '../i18n/richText';

const TONES = {
  blue: 'text-blue-700 dark:text-blue-300',
  green: 'text-emerald-700 dark:text-emerald-300',
};

export function RichText({ parts, boldClass }: { parts: TextPart[]; boldClass?: string }) {
  return parts.map((part, i) =>
    part.bold ? (
      <b key={i} className={part.tone ? TONES[part.tone] : boldClass}>
        {part.text}
      </b>
    ) : (
      <span key={i}>{part.text}</span>
    ),
  );
}
