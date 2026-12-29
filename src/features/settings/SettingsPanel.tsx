import { ChevronRight } from '../../components/icons';
import { RedDot } from '../../components/RedDot';
import type { Overlay } from '../../lib/overlay';
import type { Hints } from '../hints/hints';
import type { ImportProgress } from '../import/importTimeline';
import { LANGUAGE_TITLE, LANGUAGES, t, useLanguage } from '../../i18n';

interface SettingsPanelProps {
  importing: ImportProgress | null;
  hints: Hints;
  onOpen: (o: Overlay) => void;
}

// hint는 빨간 점이 있는 동안에만 이름 아래에 보여 주는 설명
const items = (): {
  overlay: NonNullable<Overlay>;
  label: string;
  hint?: { key: 'theme' | 'about'; text: string };
}[] => [
  { overlay: 'backup', label: t.settings.export },
  { overlay: 'storage', label: t.settings.storage },
  { overlay: 'theme', label: t.settings.theme, hint: { key: 'theme', text: t.settings.themeHint } },
  { overlay: 'language', label: LANGUAGE_TITLE },
  { overlay: 'report', label: t.settings.report },
  { overlay: 'about', label: t.settings.about, hint: { key: 'about', text: t.settings.aboutHint } },
];

const ROW =
  'glass-press relative flex min-h-[52px] w-full items-center justify-between px-4 text-start disabled:opacity-40';
const NAME = 'flex items-center gap-[7px]';

export function SettingsPanel({ importing, hints, onOpen }: SettingsPanelProps) {
  const flag = LANGUAGES[useLanguage()].flag; // '시스템 설정'이면 실제로 보이는 언어의 국기
  const percent =
    importing && importing.total > 0
      ? ` ${Math.round((importing.done / importing.total) * 100)}%`
      : '';
  return (
    <div className="absolute inset-0 mx-auto max-w-[40rem] overflow-y-auto overscroll-contain px-4 pb-3 pt-10 short:pt-2 wide:pt-4 text-slate-900 dark:text-slate-100">
      <h1 className="text-xl font-bold leading-[44px]">{t.settings.title}</h1>
      <div className="glass-card mt-3 overflow-hidden rounded-[22px] py-1.5">
        <button
          type="button"
          onClick={() => onOpen('importGuide')}
          disabled={importing !== null}
          className={ROW}
        >
          <span className={NAME}>
            {importing ? `${t.home.importing}${percent}` : t.settings.import}
            {hints.importGuide && <RedDot label={t.common.newGuide} />}
          </span>
          <ChevronRight />
        </button>
        {items().map(({ overlay, label, hint }) => {
          const shown = hint && hints.features.includes(hint.key) ? hint : null;
          return (
            <button
              key={overlay}
              type="button"
              onClick={() => onOpen(overlay)}
              className={`${ROW} ${shown ? 'py-2.5' : ''}`}
            >
              <span>
                <span className={NAME}>
                  {label}
                  {overlay === 'language' && (
                    <span className="text-xl leading-none" aria-hidden="true">
                      {flag}
                    </span>
                  )}
                  {shown && <RedDot label={t.common.newGuide} />}
                </span>
                {shown && (
                  <span className="block text-[13px] leading-[18px] text-slate-600 dark:text-slate-300">
                    {shown.text}
                  </span>
                )}
              </span>
              <ChevronRight />
            </button>
          );
        })}
      </div>
    </div>
  );
}
