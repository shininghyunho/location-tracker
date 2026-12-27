import type { ReactNode } from 'react';

export const SUB = 'text-xs text-slate-600 dark:text-slate-300';

export function Card({ title, desc, children }: { title: string; desc?: string; children: ReactNode }) {
  return (
    <section className="glass-card break-keep rounded-[22px] p-4 text-sm text-slate-900 dark:text-slate-100">
      <h3 className="font-bold">{title}</h3>
      {desc && <p className={SUB}>{desc}</p>}
      <div className="pt-2.5">{children}</div>
    </section>
  );
}
