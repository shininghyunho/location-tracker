import type { Stay } from './stay';

// 웹 브라우저(npm run dev)에서는 SQLite 플러그인이 없으므로 메모리 배열로 대체한다.
// 체류(stays.ts)와 장소 이름(labels.ts)이 같은 배열을 읽고 써야 한다
export const webStays: Stay[] = [];
