import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BottomSheet } from '../../components/BottomSheet';
import { OptionList } from '../../components/OptionList';
import { getUsedBytes } from '../../db/client';
import { fmtBytes, getStorageLimit, setStorageLimit, STORAGE_LIMITS } from './storageLimit';
import { t } from '../../i18n';

const options = (): { value: number | null; label: string; desc: string }[] => [
  { value: null, label: t.storage.unlimited, desc: t.storage.unlimitedDesc },
  ...STORAGE_LIMITS.map((limit) => ({
    value: limit,
    label: fmtBytes(limit),
    desc: t.storage.limitDesc(fmtBytes(limit)),
  })),
];

interface StorageSheetProps {
  onClose: () => void;
}

export function StorageSheet({ onClose }: StorageSheetProps) {
  const [limit, setLimit] = useState(getStorageLimit);
  const { data: used } = useQuery({ queryKey: ['storage', 'used'], queryFn: getUsedBytes });

  const select = async (value: number | null) => {
    // 이미 넘은 한도를 고르면 다음 정리 때 기록이 지워지므로 먼저 확인받는다
    if (value !== null && value !== limit) {
      const now = await getUsedBytes();
      if (
        now > value &&
        !window.confirm(t.storage.confirm(fmtBytes(now), fmtBytes(value)))
      ) {
        return;
      }
    }
    setStorageLimit(value);
    setLimit(value);
  };

  return (
    <BottomSheet onClose={onClose}>
      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{t.storage.title}</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        {t.storage.used(used === undefined ? t.storage.checking : fmtBytes(used))}
      </p>
      <OptionList options={options()} value={limit} onSelect={(v) => void select(v)} />
      <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-400">
        {t.storage.note}
      </p>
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
