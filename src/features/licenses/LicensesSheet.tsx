import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { BottomSheet } from '../../components/BottomSheet';
import { loadLicenses } from './loadLicenses';
import type { Library } from './loadLicenses';
import { t } from '../../i18n';

interface LicensesSheetProps {
  onClose: () => void;
}

export function LicensesSheet({ onClose }: LicensesSheetProps) {
  const [libraries, setLibraries] = useState<Library[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    loadLicenses(Capacitor.getPlatform() === 'android')
      .then(setLibraries)
      .catch(() => setFailed(true));
  }, []);

  return (
    <BottomSheet onClose={onClose}>
      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{t.about.licenses}</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        {t.licenses.intro}
      </p>
      {failed && (
        <p role="alert" className="mt-4 text-sm text-slate-600 dark:text-slate-300">
          {t.licenses.failed}
        </p>
      )}
      {!failed && !libraries && (
        <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">{t.licenses.loading}</p>
      )}
      {libraries && (
        <ul className="mt-3 divide-y divide-slate-900/10 dark:divide-white/10">
          {libraries.map((l, i) => (
            <LibraryRow key={i} library={l} />
          ))}
        </ul>
      )}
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

function LibraryRow({ library }: { library: Library }) {
  const [open, setOpen] = useState(false);
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="min-h-[48px] w-full py-2 text-left"
      >
        <span className="block break-words text-sm font-semibold text-slate-900 dark:text-slate-100">
          {library.name}
        </span>
        <span className="block text-xs text-slate-600 dark:text-slate-400">
          {[library.version, library.license].filter(Boolean).join(' · ')}
        </span>
      </button>
      {open && (
        <p className="whitespace-pre-wrap break-words pb-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {library.text}
        </p>
      )}
    </li>
  );
}
