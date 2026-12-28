import { readText, writeText } from '../../lib/storage';

const KEY = 'placeTapHint';

export const shouldShowTapHint = () => readText(KEY) !== 'done';
export const finishTapHint = () => writeText(KEY, 'done');
