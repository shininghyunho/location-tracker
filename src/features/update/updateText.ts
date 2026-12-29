import type { UpdateState } from './appUpdate';
import { t } from '../../i18n';

export function statusText(state: UpdateState): string | null {
  switch (state.step) {
    case 'latest':
      return t.update.latest;
    case 'downloading':
      return t.update.downloading(state.version);
    case 'ready':
      return t.update.ready(state.version);
    case 'error':
      return state.message;
    default:
      return null;
  }
}

export function buttonText(state: UpdateState): string {
  if (state.step === 'checking') return t.update.checking;
  if (state.step === 'downloading') return `${state.percent}%`;
  if (state.step === 'ready') return t.update.install;
  return t.update.update;
}
