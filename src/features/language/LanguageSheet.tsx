import { useState } from 'react';
import { BottomSheet } from '../../components/BottomSheet';
import { OptionList } from '../../components/OptionList';
import { getLanguageChoice, LANGUAGE_TITLE, LANGUAGES, setLanguageChoice, t } from '../../i18n';
import { syncNativeLanguage } from '../../i18n/nativeLanguage';
import type { Language, LanguageChoice } from '../../i18n';

// 언어 이름은 번역하지 않고 그 언어로 쓴다. 읽을 수 없는 언어로 바뀌어도 자기 언어를 찾을 수 있다
const options = (): { value: LanguageChoice; label: string; desc?: string; icon?: string }[] => [
  { value: 'system', label: t.language.system, desc: t.language.systemDesc },
  ...(Object.keys(LANGUAGES) as Language[]).map((code) => ({
    value: code,
    label: LANGUAGES[code].name,
    desc: LANGUAGES[code].dialCode,
    icon: LANGUAGES[code].flag,
  })),
];

interface LanguageSheetProps {
  onClose: () => void;
}

export function LanguageSheet({ onClose }: LanguageSheetProps) {
  const [choice, setChoice] = useState(getLanguageChoice);

  const select = (value: LanguageChoice) => {
    setLanguageChoice(value);
    syncNativeLanguage();
    setChoice(value);
  };

  return (
    <BottomSheet onClose={onClose} title={LANGUAGE_TITLE} closeButton>
      <OptionList options={options()} value={choice} onSelect={select} />
    </BottomSheet>
  );
}
