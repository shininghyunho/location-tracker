import { runUpdate, useUpdateState } from './appUpdate';
import type { Proposal } from './proposal';
import { buttonText, statusText } from './updateText';

interface UpdateDialogProps {
  proposal: Proposal;
  onClose: () => void;
}

export function UpdateDialog({ proposal, onClose }: UpdateDialogProps) {
  const state = useUpdateState();
  const text = statusText(state);
  const busy = state.step === 'checking' || state.step === 'downloading';
  return (
    <div
      className="fixed inset-0 z-overlay flex items-center justify-center bg-black/25 p-6 dark:bg-black/45"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="update-title"
        className="glass-panel w-full max-w-xs rounded-xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="update-title" className="text-lg font-bold text-slate-900 dark:text-slate-100">
          새 버전이 나왔어요
        </h2>
        <p className="mt-2 text-sm text-slate-700 dark:text-slate-200">
          {proposal.current} → <span className="font-semibold">{proposal.latest}</span>
        </p>
        {/* 상태 문구가 나타나도 버튼 위치가 움직이지 않게 두 줄 높이를 비워 둔다 */}
        <p role="status" className="mt-1 min-h-10 text-sm text-slate-600 dark:text-slate-300">
          {text ?? '업데이트해도 위치 기록은 그대로 남아요.'}
        </p>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 glass-button glass-press rounded-lg py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
          >
            {busy ? '닫기' : '나중에'}
          </button>
          <button
            type="button"
            onClick={() => void runUpdate()}
            disabled={busy}
            className="flex-1 rounded-lg bg-blue-600 py-2.5 text-sm font-semibold tabular-nums text-white disabled:opacity-60"
          >
            {buttonText(state)}
          </button>
        </div>
      </div>
    </div>
  );
}
