import type { ReactNode } from 'react';
import type { Tab } from '../lib/tab';
import { useSwipe } from '../lib/useSwipe';
import { SelectionMarker } from './SelectionMarker';

const TABS: { tab: Tab; label: string; icon: ReactNode }[] = [
  {
    tab: 'home',
    label: '홈',
    icon: <path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />,
  },
  { tab: 'stats', label: '통계', icon: <path d="M5 20v-7M12 20V4M19 20v-11" /> },
  {
    tab: 'search',
    label: '검색',
    icon: (
      <>
        <circle cx="11" cy="11" r="6.5" />
        <path d="M16 16l4.5 4.5" />
      </>
    ),
  },
  {
    tab: 'settings',
    label: '설정',
    icon: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-2.8 1.17V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-2.9-1.08l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0-1.17-2.8H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.08-2.9l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 2.8 1.17l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </>
    ),
  },
];

interface BottomNavProps {
  current: Tab;
  importHint: boolean;
  onSelect: (tab: Tab) => void;
}

// 목록을 가리지 않도록 화면 위에 띄우지 않고 스크롤 칸 아래의 전용 칸에 둔다.
// overflow-hidden은 막대 그림자가 위쪽 목록으로 번지는 것을 막는다
export function BottomNav({ current, importHint, onSelect }: BottomNavProps) {
  // 통계 본문과 같은 방향: 왼쪽으로 쓸면 홈→통계→검색→설정→홈, 오른쪽으로 쓸면 반대로 돈다
  const turn = (delta: number) => {
    const i = TABS.findIndex((t) => t.tab === current);
    onSelect(TABS[(i + delta + TABS.length) % TABS.length].tab);
  };
  const swipe = useSwipe(
    () => turn(1),
    () => turn(-1),
  );
  return (
    <nav
      {...swipe}
      aria-label="주요 화면"
      className="shrink-0 overflow-hidden border-t border-[color:var(--glass-edge)] px-4 pb-6 pt-2"
    >
      <div className="glass-nav relative flex h-16 items-center rounded-[32px] p-1">
        <SelectionMarker className="rounded-[28px] bg-blue-700/[0.12] dark:bg-blue-300/[0.18]" />
        {TABS.map(({ tab, label, icon }) => {
          const active = tab === current;
          const hint = tab === 'settings' && importHint;
          return (
            <button
              key={tab}
              type="button"
              aria-label={hint ? `${label} (가져오기 안내 있음)` : undefined}
              data-selected={active || undefined}
              aria-current={active ? 'page' : undefined}
              onClick={() => onSelect(tab)}
              className={`relative flex h-14 flex-1 flex-col items-center justify-center gap-[3px] rounded-[28px] transition-colors duration-200 motion-reduce:transition-none ${
                active ? 'text-blue-700 dark:text-blue-300' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <span className="relative">
                <svg
                  viewBox="0 0 24 24"
                  className="h-[22px] w-[22px]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  {icon}
                </svg>
                {hint && (
                  <span
                    className="absolute -right-[5px] -top-0.5 h-[9px] w-[9px] rounded-full bg-red-500"
                    aria-hidden="true"
                  />
                )}
              </span>
              <span className="text-xs font-semibold leading-[14px]">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
