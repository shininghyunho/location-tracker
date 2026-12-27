import { AppMenu } from './AppMenu';
import type { AppMenuProps } from './AppMenu';

interface AppHeaderProps extends AppMenuProps {
  isCollecting: boolean;
  onTitleTap: () => void;
  onSearch: () => void;
}

export function AppHeader({ isCollecting, onTitleTap, onSearch, ...menu }: AppHeaderProps) {
  const { onOverlayChange } = menu;
  return (
    <header className="flex items-center justify-between pt-6">
      <h1>
        <button
          type="button"
          onClick={onTitleTap}
          className="text-xl font-bold text-slate-900 dark:text-slate-100"
        >
          위치트래커
        </button>
      </h1>
      <div className="flex items-center gap-1.5">
        {/* 상태 표시만 — 시작/중지 행동은 시트 안(CollectorSheet)으로. 꺼짐은 amber로 시선 유도 */}
        <button
          type="button"
          onClick={() => onOverlayChange('collector')}
          className={`glass glass-press h-10 whitespace-nowrap rounded-full px-3 text-xs font-semibold ${
            isCollecting
              ? 'text-emerald-800 dark:text-emerald-300'
              : 'text-amber-800 dark:text-amber-300'
          }`}
        >
          {isCollecting ? '● 수집 중' : '○ 수집 꺼짐'}
        </button>
        <button
          type="button"
          aria-label="장소 검색"
          onClick={onSearch}
          className="glass glass-press flex h-10 w-10 items-center justify-center rounded-full"
        >
          <svg
            viewBox="0 0 16 16"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <circle cx="7" cy="7" r="4.5" />
            <line x1="10.5" y1="10.5" x2="14" y2="14" strokeLinecap="round" />
          </svg>
        </button>
        <button
          type="button"
          aria-label="통계"
          onClick={() => onOverlayChange('stats')}
          className="glass glass-press flex h-10 w-10 items-center justify-center rounded-full"
        >
          <svg viewBox="0 0 16 16" className="h-5 w-5" fill="currentColor" aria-hidden="true">
            <rect x="1.5" y="8" width="3" height="6.5" rx="0.75" />
            <rect x="6.5" y="4" width="3" height="10.5" rx="0.75" />
            <rect x="11.5" y="1.5" width="3" height="13" rx="0.75" />
          </svg>
        </button>
        <AppMenu {...menu} />
      </div>
    </header>
  );
}
