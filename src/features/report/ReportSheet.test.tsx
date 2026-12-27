// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CATEGORIES as SERVER_CATEGORIES, parseReport } from '../../../server/src/report';
import { recordError } from '../../lib/errorLog';
import { CATEGORIES, EMPTY_DRAFT } from './report';
import { ReportSheet } from './ReportSheet';

vi.mock('@capacitor/app', () => ({ App: { getInfo: async () => ({ version: '0.10.0-beta' }) } }));
vi.mock('@capacitor/device', () => ({
  Device: {
    getInfo: async () => ({ manufacturer: 'samsung', model: 'SM-S921N', platform: 'android', osVersion: '16' }),
  },
}));

const { post } = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock('@capacitor/core', () => ({ CapacitorHttp: { post } }));
const respond = (status: number) => post.mockResolvedValueOnce({ status });

function Host() {
  const [open, setOpen] = useState(true);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  return open ? (
    <ReportSheet draft={draft} onDraftChange={setDraft} onClose={() => setOpen(false)} />
  ) : (
    <button type="button" onClick={() => setOpen(true)}>
      다시 열기
    </button>
  );
}

const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name });
const tap = (name: string | RegExp) => fireEvent.click(button(name));
const textarea = () => screen.getByRole<HTMLTextAreaElement>('textbox');

async function goToConfirm(message: string) {
  render(<Host />);
  tap(/버튼을 눌러도 안 돼요/);
  tap('다음');
  fireEvent.change(textarea(), { target: { value: message } });
  tap('다음');
  await screen.findByText('이대로 제출할까요?');
}

beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  });
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  post.mockReset();
});
afterEach(cleanup);

describe('버그 신고', () => {
  it('문제를 고르기 전에는 다음으로 갈 수 없다', () => {
    render(<Host />);
    expect(button('다음').disabled).toBe(true);
    tap(/그 밖의 문제/);
    expect(button('다음').disabled).toBe(false);
  });

  it('확인 화면에 보여 준 내용을, 제출을 누른 뒤에만 그대로 보낸다', async () => {
    recordError('error', 'backup', '내보내기 실패');
    recordError('error', 'backup', '내보내기 실패');
    await goToConfirm('반응이 없어요');
    for (const text of ['버튼을 눌러도 안 돼요', '반응이 없어요', '0.10.0-beta', 'samsung SM-S921N, 안드로이드 16', '[backup] 내보내기 실패 (2번)']) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    expect(post).not.toHaveBeenCalled();

    recordError('error', 'late', '확인 화면을 본 뒤에 난 오류');
    respond(201);
    tap('제출하기');
    await screen.findByText('신고를 제출했어요');
    expect(post).toHaveBeenCalledTimes(1);
    expect(post.mock.calls[0][0].data).toEqual({
      category: 'button',
      message: '반응이 없어요',
      appVersion: '0.10.0-beta',
      device: 'samsung SM-S921N, 안드로이드 16',
      errors: ['[backup] 내보내기 실패 (2번)'],
    });
  });

  it.each([
    [429, /신고가 많아요/],
    [502, /서버에 문제가 있어요/],
  ])('서버가 %i로 답하면 이유를 알리고 다시 제출할 수 있다', async (status, text) => {
    await goToConfirm('반응이 없어요');
    respond(status);
    tap('제출하기');
    expect((await screen.findByRole('alert')).textContent).toMatch(text);
    respond(201);
    tap('다시 제출하기');
    await screen.findByText('신고를 제출했어요');
  });

  it('인터넷이 안 되면 알리고, 닫았다 열어도 적은 내용이 남는다', async () => {
    await goToConfirm('반응이 없어요');
    post.mockRejectedValueOnce(new Error('offline'));
    tap('제출하기');
    expect((await screen.findByRole('alert')).textContent).toMatch(/인터넷 연결/);
    tap('이전');
    tap('이전');
    tap('닫기');
    tap('다시 열기');
    tap('다음');
    expect(textarea().value).toBe('반응이 없어요');
  });

  it('제출하는 동안 버튼을 막고, 제출한 뒤 다시 열면 비어 있다', async () => {
    await goToConfirm('반응이 없어요');
    let finish = (_: { status: number }) => {};
    post.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    tap('제출하기');
    expect(button('제출하는 중…').disabled).toBe(true);
    finish({ status: 201 });
    await screen.findByText('신고를 제출했어요');
    tap('닫기');
    tap('다시 열기');
    expect(button('다음').disabled).toBe(true);
  });

  it('종류와 최대 길이의 신고가 서버 검사를 통과한다', async () => {
    expect(Object.fromEntries(CATEGORIES.map((c) => [c.value, c.label]))).toEqual(SERVER_CATEGORIES);
    // 숫자는 지워지므로 서로 다른 오류가 되게 한글로 구분한다
    for (let i = 0; i < 25; i++) recordError('error', 'tag', String.fromCharCode(0xac00 + i).repeat(300));
    await goToConfirm('가'.repeat(1000));
    respond(201);
    tap('제출하기');
    await screen.findByText('신고를 제출했어요');
    const { data } = post.mock.calls[0][0];
    expect(parseReport(data)).toEqual(data);
    expect(JSON.stringify(data).length).toBeLessThan(10_000);
  });
});
