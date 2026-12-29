import { t } from '../i18n';

interface AppHeaderProps {
  isCollecting: boolean;
  onTitleTap: () => void;
  onStatusTap: () => void;
}

export function AppHeader({ isCollecting, onTitleTap, onStatusTap }: AppHeaderProps) {
  return (
    <header className="flex items-center justify-between pt-6 short:pt-0 wide:pt-0">
      <h1>
        <button
          type="button"
          onClick={onTitleTap}
          className="flex items-center gap-2 text-start text-xl font-bold text-slate-900 dark:text-slate-100"
        >
          <img src="/favicon.svg" alt="" className="size-7 shrink-0" />
          {t.appName}
        </button>
      </h1>
      {/* 상태 표시만 — 시작/중지 행동은 시트 안(CollectorSheet)으로. 꺼짐은 amber로 시선 유도 */}
      <button
        type="button"
        onClick={onStatusTap}
        className={`glass glass-press h-11 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold ${
          isCollecting
            ? 'text-emerald-800 dark:text-emerald-300'
            : 'text-amber-800 dark:text-amber-300'
        }`}
      >
        {isCollecting ? t.home.collecting : t.home.notCollecting}
      </button>
    </header>
  );
}
