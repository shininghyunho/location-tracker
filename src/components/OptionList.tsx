import { SelectionMarker } from './SelectionMarker';

interface OptionListProps<T> {
  options: { value: T; label: string; desc?: string; icon?: string }[];
  value: T;
  onSelect: (value: T) => void;
}

// 설정 시트에서 여러 항목 중 하나를 고르는 목록
export function OptionList<T extends string | number | null>({ options, value, onSelect }: OptionListProps<T>) {
  return (
    <div className="relative mt-3 flex flex-col gap-2">
      {options.map((opt) => (
        <button
          key={String(opt.value)}
          type="button"
          data-selected={value === opt.value || undefined}
          onClick={() => onSelect(opt.value)}
          className={`flex w-full items-center justify-between glass-button rounded-[18px] px-4 py-3 text-start ${
            value === opt.value ? '' : 'glass-press'
          }`}
        >
          {opt.icon && (
            <span className="me-3 text-2xl leading-none" aria-hidden="true">
              {opt.icon}
            </span>
          )}
          <span className="flex-1">
            <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
              <bdi>{opt.label}</bdi>
            </span>
            {opt.desc && (
              <span className="mt-0.5 block text-xs text-slate-600 dark:text-slate-300">
                <bdi>{opt.desc}</bdi>
              </span>
            )}
          </span>
          <span
            className={`text-blue-700 transition-opacity duration-200 motion-reduce:transition-none dark:text-blue-300 ${
              value === opt.value ? '' : 'opacity-0'
            }`}
            aria-hidden="true"
          >
            ✓
          </span>
        </button>
      ))}
      <SelectionMarker className="rounded-[18px] outline outline-2 -outline-offset-2 outline-blue-500 dark:outline-blue-400" />
    </div>
  );
}
