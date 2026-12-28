// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DonateSection } from './DonateSection';

const config = vi.hoisted(() => ({ DONATE_URL: '' }));
vi.mock('./donate', () => config);

afterEach(cleanup);

describe('DonateSection', () => {
  it('주소가 없으면 아무것도 보여 주지 않는다', () => {
    config.DONATE_URL = '';
    const { container } = render(<DonateSection />);
    expect(container.childElementCount).toBe(0);
  });

  it('주소가 있으면 후원 페이지를 새 창으로 여는 링크와 안내를 보여 준다', () => {
    config.DONATE_URL = 'https://example.com/donate';
    render(<DonateSection />);
    const link = screen.getByRole('link', { name: '개발자 후원하기' });
    expect(link.getAttribute('href')).toBe('https://example.com/donate');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(screen.getByText(/후원하지 않아도 모든 기능을 쓸 수 있어요/)).toBeTruthy();
  });
});
