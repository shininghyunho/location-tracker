import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BottomSheet } from '../../components/BottomSheet';
import { OptionList } from '../../components/OptionList';
import { getUsedBytes } from '../../db/client';
import { fmtBytes, getStorageLimit, setStorageLimit, STORAGE_LIMITS } from './storageLimit';

const OPTIONS: { value: number | null; label: string; desc: string }[] = [
  { value: null, label: '제한 없음', desc: '용량 때문에 기록을 지우지 않아요' },
  ...STORAGE_LIMITS.map((limit) => ({
    value: limit,
    label: fmtBytes(limit),
    desc: `${fmtBytes(limit)}를 넘으면 오래된 위치부터 지워요`,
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
        !window.confirm(
          `지금 ${fmtBytes(now)}를 쓰고 있어요. ${fmtBytes(value)}로 제한하면 오래된 위치가 지워지고 되돌릴 수 없어요. 계속할까요?`,
        )
      ) {
        return;
      }
    }
    setStorageLimit(value);
    setLimit(value);
  };

  return (
    <BottomSheet onClose={onClose}>
      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">저장 용량</h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        현재 사용량 {used === undefined ? '확인 중…' : fmtBytes(used)}
      </p>
      <OptionList options={OPTIONS} value={limit} onSelect={(v) => void select(v)} />
      <p className="mt-2.5 text-xs text-slate-400 dark:text-slate-500">
        앱을 열 때 하루 한 번 확인해요. 위치를 지운 날은 지도에 이동 경로가 나오지 않지만, 머문 장소와
        통계는 남아요.
      </p>
      <button
        type="button"
        onClick={onClose}
        className="mt-5 w-full rounded-lg border border-slate-300 py-2.5 text-sm font-semibold text-slate-600 dark:border-slate-600 dark:text-slate-300"
      >
        닫기
      </button>
    </BottomSheet>
  );
}
