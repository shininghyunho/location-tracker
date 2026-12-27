import type { ReactNode } from 'react';
import type { TextPart } from './yearSummary';

// 요약 문장. 굵게 표시할 부분은 계산 쪽(TextPart)에서 정한다
export function SummaryLines({ lines, className }: { lines: TextPart[][]; className: string }) {
  return (
    <ul className={`flex flex-col ${className}`}>
      {lines.map((line, i) => (
        <li key={i}>
          {line.map((part, j) =>
            part.bold ? <b key={j}>{part.text}</b> : <span key={j}>{part.text}</span>,
          )}
        </li>
      ))}
    </ul>
  );
}

// 일·주·월의 맨 위 카드. children은 문장 아래에 붙는 기록 기간 안내
export function SummaryCard({
  type,
  lines,
  children,
}: {
  type: string;
  lines: TextPart[][];
  children?: ReactNode;
}) {
  return (
    <section className="glass-card break-keep rounded-[22px] p-4 text-sm text-slate-900 dark:text-slate-100">
      <h3 className="pb-2 text-xl font-bold">{type}</h3>
      <SummaryLines lines={lines} className="gap-2" />
      {children}
    </section>
  );
}
