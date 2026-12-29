import { useState } from 'react';
import { BottomSheet } from '../../components/BottomSheet';
import { OptionList } from '../../components/OptionList';
import { getThemeMode, setThemeMode } from '../../lib/theme';
import type { ThemeMode } from '../../lib/theme';
import { t } from '../../i18n';

const options = (): { value: ThemeMode; label: string; desc: string }[] => [
  { value: 'system', label: t.theme.system, desc: t.theme.systemDesc },
  { value: 'light', label: t.theme.light, desc: t.theme.lightDesc },
  { value: 'dark', label: t.theme.dark, desc: t.theme.darkDesc },
];

interface ThemeSheetProps {
  onClose: () => void;
}

export function ThemeSheet({ onClose }: ThemeSheetProps) {
  const [mode, setMode] = useState(getThemeMode());

  const select = (value: ThemeMode) => {
    setThemeMode(value);
    setMode(value);
  };

  return (
    <BottomSheet onClose={onClose}>
      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{t.theme.title}</h2>
      <OptionList options={options()} value={mode} onSelect={select} />
      <button
        type="button"
        onClick={onClose}
        className="mt-5 w-full glass-button glass-press rounded-full py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
      >
        {t.common.close}
      </button>
    </BottomSheet>
  );
}
