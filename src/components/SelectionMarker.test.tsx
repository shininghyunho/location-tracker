// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SelectionMarker } from './SelectionMarker';

// jsdom은 위치를 계산하지 않으므로, 항목마다 40px씩 아래에 있는 것으로 정해 준다
beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const i = Number(this.getAttribute('data-i') ?? 0);
    return new DOMRect(0, i * 40, 100, 30);
  });
  vi.stubGlobal(
    'DOMRect',
    class {
      left: number;
      top: number;
      width: number;
      height: number;
      constructor(x: number, y: number, w: number, h: number) {
        this.left = x;
        this.top = y;
        this.width = w;
        this.height = h;
      }
    },
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function List({ items, selected }: { items: number[]; selected: number | null }) {
  return (
    <div>
      {items.map((i) => (
        <span key={i} data-i={i} data-selected={selected === i || undefined} />
      ))}
      <SelectionMarker className="" />
    </div>
  );
}

function setup(selected: number | null) {
  const view = render(<List items={[0, 1, 2]} selected={selected} />);
  const marker = view.container.querySelector<HTMLElement>('.selection-marker')!;
  return {
    marker,
    select: (next: number | null, items = [0, 1, 2]) => view.rerender(<List items={items} selected={next} />),
  };
}

it('처음부터 선택된 항목 위에 표시하고, 다른 항목을 고르면 그 위치로 옮긴다', () => {
  const { marker, select } = setup(1);
  expect(marker.style.transform).toBe('translate(0px, 40px)');
  expect(marker.style.opacity).toBe('1');
  select(2);
  expect(marker.style.transform).toBe('translate(0px, 80px)');
  expect(marker.style.transition).toBe('');
});

it('선택을 풀면 그 자리에서 사라지고, 다시 고르면 새 자리에서 나타난다', () => {
  const { marker, select } = setup(1);
  select(null);
  expect(marker.style.transform).toBe('translate(0px, 40px)');
  expect(marker.style.opacity).toBe('0');
  select(2);
  expect(marker.style.transform).toBe('translate(0px, 80px)');
  expect(marker.style.opacity).toBe('1');
});

it('선택한 항목이 삭제되면 표시를 숨긴다', () => {
  const { marker, select } = setup(1);
  select(null, [0, 2]);
  expect(marker.style.opacity).toBe('0');
});
