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
          className={`flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left ${
            value === opt.value
              ? 'border-blue-500 bg-blue-50 dark:border-blue-400 dark:bg-blue-950'
              : 'border-slate-200 dark:border-slate-700'
          }`}
        >
          <span>
            <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
              {opt.label}
            </span>
            <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{opt.desc}</span>
          </span>
          {value === opt.value && (
            <span className="text-blue-500 dark:text-blue-400" aria-hidden="true">
              ✓
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
