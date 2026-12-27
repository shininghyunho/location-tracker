import type { UpdateState } from './appUpdate';

export function statusText(state: UpdateState): string | null {
  switch (state.step) {
    case 'latest':
      return '최신 버전을 쓰고 있어요.';
    case 'downloading':
      return `v${state.version} 버전을 내려받고 있어요.`;
    case 'ready':
      return `v${state.version} 버전을 다 받았어요. 설치 화면이 안 보이면 [설치]를 눌러주세요.`;
    case 'error':
      return state.message;
    default:
      return null;
  }
}

export function buttonText(state: UpdateState): string {
  if (state.step === 'checking') return '확인 중…';
  if (state.step === 'downloading') return `${state.percent}%`;
  if (state.step === 'ready') return '설치';
  return '업데이트';
}
