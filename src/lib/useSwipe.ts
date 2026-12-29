import { useRef } from 'react';
import type { TouchEvent } from 'react';
import { isRtl } from '../i18n';

interface SwipeHandlers {
  onTouchStart: (e: TouchEvent) => void;
  onTouchEnd: (e: TouchEvent) => void;
}

// 왼쪽으로 쓸면 다음, 오른쪽으로 쓸면 이전. 오른쪽에서 왼쪽으로 쓰는 언어에서는 반대다.
// 가로 우세 스와이프만 잡는다 — 세로 스크롤·탭을 가로채지 않도록 dx가 dy보다 확실히 클 때만 발동
export function useSwipe(onNext: () => void, onPrev: () => void): SwipeHandlers {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart: (e) => {
      const t = e.changedTouches[0];
      start.current = { x: t.clientX, y: t.clientY };
    },
    onTouchEnd: (e) => {
      if (!start.current) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - start.current.x;
      const dy = t.clientY - start.current.y;
      start.current = null;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      if (dx < 0 !== isRtl()) onNext();
      else onPrev();
    },
  };
}
