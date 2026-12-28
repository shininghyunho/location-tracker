import type { Stay } from '../../db/stays';

// 홈에서 고른 체류 카드 — 한 번에 하나만. 'ongoing'은 아직 저장 전이라 id가 없는 진행 중 체류
export type Selection = Stay | 'ongoing' | null;
