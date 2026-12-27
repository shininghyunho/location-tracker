interface OptionListProps<T> {
  options: { value: T; label: string; desc: string }[];
  value: T;
  onSelect: (value: T) => void;
}

// 설정 시트에서 여러 항목 중 하나를 고르는 목록
export function OptionList<T extends string | number | null>({ options, value, onSelect }: OptionListProps<T>) {
  return (
    <div className="mt-3 space-y-2">
      {options.map((opt) => (
        <button
          key={String(opt.value)}
          type="button"
          onClick={() => onSelect(opt.value)}
          className={`flex w-full items-center justify-between glass-button rounded-[18px] px-4 py-3 text-left ${
            value === opt.value
              ? 'outline outline-2 -outline-offset-2 outline-blue-500 dark:outline-blue-400'
              : 'glass-press'
          }`}
        >
          <span>
            <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
              {opt.label}
            </span>
            <span className="mt-0.5 block text-xs text-slate-600 dark:text-slate-300">{opt.desc}</span>
          </span>
          {value === opt.value && (
            <span className="text-blue-700 dark:text-blue-300" aria-hidden="true">
              ✓
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
