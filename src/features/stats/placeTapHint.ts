import { readText, writeText } from '../../lib/storage';

const KEY = 'placeTapHint';

export const shouldShowTapHint = () => readText(KEY) !== 'done';
export const finishTapHint = () => writeText(KEY, 'done');

// 힌디어와 아랍어는 옆 글자와 이어지거나 합쳐져 보이므로, 글자가 아니라 단어로 나눈다
const JOINED = /[\u0600-\u06ff\u0900-\u097f]/;
export const splitHint = (text: string) => (JOINED.test(text) ? text.split(/(?<= )/) : [...text]);
