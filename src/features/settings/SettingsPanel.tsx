import { ChevronRight } from '../../components/icons';
import type { Overlay } from '../../lib/overlay';
import type { ImportProgress } from '../import/importTimeline';

interface SettingsPanelProps {
  importing: ImportProgress | null;
  importHint: { show: boolean; dismiss: () => void };
  onOpen: (o: Overlay) => void;
}

const ITEMS: { overlay: Overlay; label: string }[] = [
  { overlay: 'backup', label: '내보내기' },
  { overlay: 'storage', label: '저장 용량' },
  { overlay: 'theme', label: '테마' },
  { overlay: 'report', label: '버그 신고' },
  { overlay: 'about', label: '앱 정보' },
];

const ROW = 'glass-press flex h-[52px] w-full items-center justify-between px-4 text-left disabled:opacity-40';

export function SettingsPanel({ importing, importHint, onOpen }: SettingsPanelProps) {
  const percent =
    importing && importing.total > 0
      ? ` ${Math.round((importing.done / importing.total) * 100)}%`
      : '';
  return (
    <div className="absolute inset-0 overflow-y-auto overscroll-contain px-4 pb-3 pt-10 text-slate-900 dark:text-slate-100">
      <h1 className="text-xl font-bold leading-[44px]">설정</h1>
      <div className="glass-card mt-3 overflow-hidden rounded-[22px] py-1.5">
        <button
          type="button"
          onClick={() => {
            importHint.dismiss();
            onOpen('importGuide');
          }}
          disabled={importing !== null}
          className={ROW}
        >
          {importing ? `가져오는 중…${percent}` : '가져오기'}
          {importHint.show ? (
            <span className="h-[9px] w-[9px] rounded-full bg-red-500" aria-hidden="true" />
          ) : (
            <ChevronRight />
          )}
        </button>
        {ITEMS.map(({ overlay, label }) => (
          <button key={label} type="button" onClick={() => onOpen(overlay)} className={ROW}>
            {label}
            <ChevronRight />
          </button>
        ))}
      </div>
    </div>
  );
}
