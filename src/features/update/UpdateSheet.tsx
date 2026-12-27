import { BottomSheet } from '../../components/BottomSheet';
import { runUpdate, useUpdateState } from './appUpdate';
import type { Proposal } from './proposal';
import { buttonText, statusText } from './updateText';

interface UpdateSheetProps {
  proposal: Proposal;
  onClose: () => void;
}

export function UpdateSheet({ proposal, onClose }: UpdateSheetProps) {
  const state = useUpdateState();
  const text = statusText(state);
  const busy = state.step === 'checking' || state.step === 'downloading';
  return (
    <BottomSheet onClose={onClose} compact>
      <div className="flex items-center gap-2">
        <div className="min-w-0 grow">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">새 버전 {proposal.latest}</h2>
          <p role="status" className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
            {text ?? `지금 버전 ${proposal.current}`}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 glass-button glass-press rounded-full px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
        >
          {busy ? '닫기' : '나중에'}
        </button>
        <button
          type="button"
          onClick={() => void runUpdate()}
          disabled={busy}
          className="shrink-0 rounded-full bg-blue-600 px-3.5 py-2 text-xs font-semibold tabular-nums text-white disabled:opacity-60"
        >
          {buttonText(state)}
        </button>
      </div>
    </BottomSheet>
  );
}
