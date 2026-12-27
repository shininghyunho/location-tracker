import { useState } from 'react';
import { BottomSheet } from '../../components/BottomSheet';
import { OptionList } from '../../components/OptionList';
import { getThemeMode, setThemeMode } from '../../lib/theme';
import type { ThemeMode } from '../../lib/theme';

const OPTIONS: { value: ThemeMode; label: string; desc: string }[] = [
  { value: 'system', label: '시스템 설정', desc: '폰의 다크 모드 설정을 따라가요' },
  { value: 'light', label: '라이트 모드', desc: '항상 밝은 화면으로 보여요' },
  { value: 'dark', label: '다크 모드', desc: '항상 어두운 화면으로 보여요' },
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
      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">테마</h2>
      <OptionList options={OPTIONS} value={mode} onSelect={select} />
      <button
        type="button"
        onClick={onClose}
        className="mt-5 w-full glass-button glass-press rounded-full py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
      >
        닫기
      </button>
    </BottomSheet>
  );
}
