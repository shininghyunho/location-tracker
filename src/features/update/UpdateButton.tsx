import { runUpdate, useUpdateState } from './appUpdate';
import { buttonText, statusText } from './updateText';
import { t } from '../../i18n';

export function UpdateButton({ version }: { version: string }) {
  const state = useUpdateState();
  const text = statusText(state);
  return (
    <>
      <div className="flex items-center justify-between">
        <p>{t.about.version(version)}</p>
        <button
          type="button"
          onClick={() => void runUpdate()}
          disabled={state.step === 'checking' || state.step === 'downloading'}
          className="rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold tabular-nums text-white disabled:opacity-60"
        >
          {buttonText(state)}
        </button>
      </div>
      {text && (
        <p role="status" className="mt-1.5 text-slate-700 dark:text-slate-200">
          {text}
        </p>
      )}
    </>
  );
}
