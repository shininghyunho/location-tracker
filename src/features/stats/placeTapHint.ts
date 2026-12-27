const KEY = 'placeTapHint';

export const shouldShowTapHint = () => localStorage.getItem(KEY) !== 'done';
export const finishTapHint = () => localStorage.setItem(KEY, 'done');
