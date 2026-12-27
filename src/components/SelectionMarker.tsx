import { useCallback, useLayoutEffect, useRef } from 'react';

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

function boxOf(item: Element, parent: HTMLElement): Box {
  const r = item.getBoundingClientRect();
  const p = parent.getBoundingClientRect();
  return { x: r.left - p.left - parent.clientLeft, y: r.top - p.top - parent.clientTop, w: r.width, h: r.height };
}

// .selection-fold 칸이 펼쳐지거나 접히는 중이면, 그 움직임이 끝났을 때의 위치와 크기를 계산한다
function settledBoxOf(item: Element, parent: HTMLElement): Box {
  const box = boxOf(item, parent);
  for (const fold of parent.querySelectorAll<HTMLElement>('.selection-fold')) {
    const content = fold.firstElementChild?.firstElementChild;
    const end = 'open' in fold.dataset && content ? content.getBoundingClientRect().height : 0;
    const rest = end - fold.getBoundingClientRect().height;
    if (item.contains(fold)) box.h += rest;
    else if (fold.compareDocumentPosition(item) & Node.DOCUMENT_POSITION_FOLLOWING) box.y += rest;
  }
  return box;
}

// 1px 미만의 차이는 계산 오차로 본다. 움직이는 중에 다시 재도 움직임이 끊기지 않는다
const isSame = (a: Box, b: Box) =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.w - b.w), Math.abs(a.h - b.h)) < 1;

// 선택 표시(배경색·테두리)를 선택된 항목으로 옮긴다. position이 지정된 부모의 바로 아래에 두고,
// 선택된 항목에 data-selected를 붙여 쓴다. 시간과 속도 곡선은 index.css의 --selection-move에 있다
export function SelectionMarker({ className }: { className: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const state = useRef({ ready: false, shown: false, item: null as Element | null, box: null as Box | null });

  const update = useCallback(() => {
    const marker = ref.current;
    const parent = marker?.parentElement;
    if (!marker || !parent) return;
    const s = state.current;

    const place = (box: Box) => {
      s.box = box;
      marker.style.transform = `translate(${box.x}px, ${box.y}px)`;
      marker.style.width = `${box.w}px`;
      marker.style.height = `${box.h}px`;
    };
    const show = (shown: boolean) => {
      s.shown = shown;
      marker.style.opacity = shown ? '1' : '0';
    };
    const withoutMotion = (change: () => void) => {
      marker.style.transition = 'none';
      change();
      marker.getBoundingClientRect(); // 바뀐 위치를 먼저 확정해야 transition을 되돌려도 움직이지 않는다
      marker.style.transition = '';
    };

    const selected = parent.querySelector('[data-selected]');
    const item = selected ?? s.item;
    const isFirst = !s.ready;
    const isSameItem = item === s.item;
    s.ready = true;
    s.item = item;

    // 선택했던 항목이 삭제되면 다른 항목 위에 표시가 남지 않게 바로 숨긴다
    if (!item || !parent.contains(item)) {
      s.item = null;
      withoutMotion(() => show(false));
      return;
    }

    const end = settledBoxOf(item, parent);
    if (selected && isFirst) {
      withoutMotion(() => {
        place(end);
        show(true);
      });
    } else if (selected && !s.shown) {
      withoutMotion(() => place(boxOf(item, parent)));
      place(end);
      show(true);
    } else if (selected && isSameItem) {
      // 선택은 그대로인데 화면 크기나 목록이 바뀐 경우
      if (!s.box || !isSame(s.box, end)) withoutMotion(() => place(end));
    } else {
      if (!s.box || !isSame(s.box, end)) place(end);
      show(selected !== null);
    }
  }, []);

  // 선택은 부모가 다시 그려질 때 바뀌므로 그릴 때마다 확인한다
  useLayoutEffect(update);

  useLayoutEffect(() => {
    const parent = ref.current?.parentElement;
    if (!parent) return;
    const observer = new ResizeObserver(update);
    observer.observe(parent);
    return () => observer.disconnect();
  }, [update]);

  return <div ref={ref} aria-hidden="true" className={`selection-marker ${className}`} />;
}
