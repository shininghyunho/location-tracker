import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { BottomSheet } from '../../components/BottomSheet';
import { loadLicenses } from './loadLicenses';
import type { Library } from './loadLicenses';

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
      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">외부 라이브러리 라이선스</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        위치트래커에 들어 있는 외부 라이브러리예요. 이름을 누르면 라이선스 내용을 볼 수 있어요. 위치트래커 자체의
        코드에는 이 라이선스가 아니라 PolyForm Noncommercial 1.0.0이 적용돼요.
      </p>
      {failed && (
        <p role="alert" className="mt-4 text-sm text-slate-600 dark:text-slate-300">
          목록을 불러오지 못했어요.
        </p>
      )}
      {!failed && !libraries && (
        <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">불러오는 중…</p>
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
        닫기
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
