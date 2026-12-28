import { DONATE_URL } from './donate';

export function DonateSection() {
  if (!DONATE_URL) return null;
  return (
    <div className="mt-4 border-t border-slate-900/10 pt-3 dark:border-white/10">
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        광고가 없고, 후원하지 않아도 모든 기능을 쓸 수 있어요.
      </p>
      <a
        href={DONATE_URL}
        target="_blank"
        rel="noreferrer"
        className="glass-button glass-press mt-2 block w-full rounded-full py-2.5 text-center text-sm font-semibold text-blue-700 dark:text-blue-300"
      >
        개발자 후원하기
      </a>
      <p className="mt-1.5 text-center text-xs text-slate-600 dark:text-slate-400">
        Buy Me a Coffee 페이지가 브라우저에서 열려요.
      </p>
    </div>
  );
}
