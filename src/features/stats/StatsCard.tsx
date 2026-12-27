import type { ReactNode } from 'react';

export const SUB = 'text-xs text-slate-500 dark:text-slate-400';

export function Card({ title, desc, children }: { title: string; desc?: string; children: ReactNode }) {
  return (
    <section className="break-keep rounded-lg bg-white p-3 text-sm text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100">
      <h3 className="font-bold">{title}</h3>
      {desc && <p className={SUB}>{desc}</p>}
      <div className="pt-2.5">{children}</div>
    </section>
  );
}
