import { useState } from 'react';
import type { SlideDir } from '../../lib/slide';
import { useSwipe } from '../../lib/useSwipe';
import { shiftPeriod, startOfPeriod } from '../stats/period';

// 달력이 보여주는 달과 달 이동. date가 든 달부터 보여준다
export function useMonthView(date: string, today: string) {
  const [month, setMonth] = useState(() => startOfPeriod('month', date)); // 'YYYY-MM-01'
  // 메인 화면과 동일하게 이동 방향의 slide-in을 한 번 재생 (열릴 땐 없음)
  const [slideDir, setSlideDir] = useState<SlideDir>(null);
  // 다음 달 첫날이 오늘보다 뒤면 미래 달 — ▶·왼쪽 스와이프 차단
  const nextDisabled = shiftPeriod('month', month, 1) > today;

  const move = (delta: number) => {
    setSlideDir(delta > 0 ? 'next' : 'prev');
    setMonth(shiftPeriod('month', month, delta));
  };

  // 왼쪽 스와이프 = 다음 달, 오른쪽 스와이프 = 이전 달
  const swipe = useSwipe(
    () => {
      if (!nextDisabled) move(1);
    },
    () => move(-1),
  );

  return { month, slideDir, nextDisabled, move, swipe };
}
