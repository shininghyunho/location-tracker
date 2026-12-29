// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { setLanguageChoice } from '../../i18n';
import { CalendarSheet } from './CalendarSheet';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const swipe = (el: Element, dx: number) => {
  fireEvent.touchStart(el, { changedTouches: [{ clientX: 200, clientY: 0 }] });
  fireEvent.touchEnd(el, { changedTouches: [{ clientX: 200 + dx, clientY: 0 }] });
};

it('버튼과 스와이프로 달을 옮기고, 미래의 달과 날짜는 막는다', () => {
  const onPick = vi.fn();
  render(
    <CalendarSheet value="2026-12-10" today="2026-12-29" dataDays={new Set()} onPick={onPick} onClose={() => {}} />,
  );
  const day = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
  expect(day('다음 달').disabled).toBe(true);
  expect(day('30').disabled).toBe(true);

  swipe(day('15'), -100); // 미래의 달이라 그대로다
  screen.getByText('2026-12');
  swipe(day('15'), 100);
  screen.getByText('2026-11');
  fireEvent.click(day('이전 달'));
  screen.getByText('2026-10');
  swipe(day('15'), -100);
  screen.getByText('2026-11');

  fireEvent.click(day('30'));
  expect(onPick).toHaveBeenCalledWith('2026-11-30');
});

it('아랍어에서는 스와이프 방향이 반대다', () => {
  vi.stubGlobal('localStorage', { getItem: () => 'ar', setItem: () => {} });
  setLanguageChoice('ar');
  render(
    <CalendarSheet value="2026-11-10" today="2026-12-29" dataDays={new Set()} onPick={() => {}} onClose={() => {}} />,
  );
  const grid = screen.getByRole('button', { name: '15' });
  swipe(grid, 100);
  screen.getByText('ديسمبر 2026');
  swipe(screen.getByRole('button', { name: '15' }), -100);
  screen.getByText('نوفمبر 2026');
});
