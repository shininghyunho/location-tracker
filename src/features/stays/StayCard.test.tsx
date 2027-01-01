// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { StayCard } from './StayCard';

afterEach(cleanup);

it('긴 장소 이름은 말줄임되고 체류 시간은 찌그러지지 않는다', () => {
  const title = '아주 긴 장소 이름 '.repeat(10).trim();
  render(
    <ul>
      <StayCard
        title={title}
        placeLabel={title}
        live={false}
        viewDate="2027-01-01"
        startTs="2027-01-01T10:00:00.000+09:00"
        endTs="2027-01-01T10:56:00.000+09:00"
        lat={37.5665}
        lng={126.978}
        selected={false}
        onClick={() => {}}
        onEdit={() => {}}
      />
    </ul>,
  );
  expect(screen.getByText(title).className).toContain('truncate');
  const duration = screen.getByText('56분');
  expect(duration.className).toContain('shrink-0');
  expect(duration.className).toContain('whitespace-nowrap');
});
