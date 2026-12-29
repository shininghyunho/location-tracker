// @vitest-environment jsdom
import { useState } from 'react';
import { App } from '@capacitor/app';
import { Device } from '@capacitor/device';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CATEGORIES as SERVER_CATEGORIES, MAX_BODY_CHARS, parseReport } from '../../../server/src/report';
import * as serverImages from '../../../server/src/images';
import { recordError } from '../../lib/errorLog';
import { MAX_IMAGE_BYTES, MAX_IMAGES, toReportImage } from './image';
import { CATEGORIES, EMPTY_DRAFT, MESSAGE_MAX } from './report';
import { ReportSheet } from './ReportSheet';
import { ko } from '../../i18n/ko';

vi.mock('@capacitor/app', () => ({ App: { getInfo: async () => ({ version: '0.10.0-beta' }) } }));
vi.mock('@capacitor/device', () => ({
  Device: {
    getInfo: async () => ({ manufacturer: 'samsung', model: 'SM-S921N', platform: 'android', osVersion: '16' }),
  },
}));

// jsdom은 이미지를 그릴 수 없어 JPG로 바꾸는 부분만 대신한다. 이름이 '깨짐'이면 읽지 못한 이미지다
vi.mock('./image', async (original) => {
  let id = 0;
  return {
    ...(await original<typeof import('./image')>()),
    toReportImage: vi.fn(async (file: File) => (file.name === '깨짐' ? null : { id: ++id, base64: btoa(file.name) })),
  };
});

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

const pick = (...names: string[]) =>
  fireEvent.change(screen.getByLabelText('이미지 파일'), {
    target: { files: names.map((name) => new File(['x'], name, { type: 'image/png' })) },
  });

function goToDetail() {
  render(<Host />);
  tap(/화면이 이상해요/);
  tap('다음');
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
    expect(Object.fromEntries(CATEGORIES.map((c) => [c, ko.report.categories[c].label]))).toEqual(SERVER_CATEGORIES);
    // 모든 값을 제한보다 길게 넣어, 앱이 자른 길이를 서버가 받는지 본다
    const long = 'x'.repeat(2000);
    vi.spyOn(App, 'getInfo').mockResolvedValueOnce({ ...(await App.getInfo()), version: long });
    vi.spyOn(Device, 'getInfo').mockResolvedValueOnce({ ...(await Device.getInfo()), model: long });
    // 숫자는 지워지므로 서로 다른 오류가 되게 한글로 구분한다
    for (let i = 0; i < 25; i++) recordError('error', long, String.fromCharCode(0xac00 + i).repeat(300));
    await goToConfirm('가'.repeat(MESSAGE_MAX));
    respond(201);
    tap('제출하기');
    await screen.findByText('신고를 제출했어요');
    const { data } = post.mock.calls[0][0];
    expect(parseReport(data)).toEqual(data);
    expect(JSON.stringify(data).length).toBeLessThanOrEqual(MAX_BODY_CHARS);
  });
});

describe('이미지 첨부', () => {
  it('장수와 용량 제한이 서버와 같다', () => {
    expect([MAX_IMAGES, MAX_IMAGE_BYTES]).toEqual([serverImages.MAX_IMAGES, serverImages.MAX_IMAGE_BYTES]);
  });

  it('고른 이미지를 빼고, 남은 이미지만 확인 화면에 보여준 뒤 보낸다', async () => {
    goToDetail();
    pick('a', 'b');
    await screen.findByText('2/3');
    tap('이미지 1 빼기');
    expect(screen.getByText('1/3')).toBeTruthy();
    tap('다음');
    await screen.findByText('이대로 제출할까요?');
    expect(screen.getAllByRole('img')).toHaveLength(1);

    post.mockResolvedValueOnce({ status: 201, data: { ok: true, imagesFailed: 0 } });
    tap('제출하기');
    await screen.findByText('신고를 제출했어요');
    expect(screen.queryByText('올리지 못한 이미지가 있어요')).toBeNull();
    const { data, dataType } = post.mock.calls[0][0];
    expect(dataType).toBe('formData');
    expect(parseReport(JSON.parse(data[0].value))).not.toBeNull();
    expect(data.slice(1).map((entry: { value: string }) => entry.value)).toEqual([btoa('b')]);
  });

  it('3장을 넘게 고르면 3장만 넣고 추가 버튼을 없앤다', async () => {
    goToDetail();
    pick('a', 'b', 'c', 'd');
    await screen.findByText('이미지는 3장까지 넣을 수 있어요.');
    expect(screen.getByText('3/3')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '이미지 추가' })).toBeNull();
  });

  it('읽지 못한 이미지는 빼고 알린다', async () => {
    goToDetail();
    pick('깨짐', 'a');
    await screen.findByText(/추가하지 못한 이미지가 있어요/);
    expect(screen.getByText('1/3')).toBeTruthy();
  });

  it('이미지를 넣는 동안 적은 글을 지우지 않고, 다음으로 넘어가지 못하게 한다', async () => {
    goToDetail();
    let finish = (_: { id: number; base64: string }) => {};
    vi.mocked(toReportImage).mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    pick('a');
    expect(button('다음').disabled).toBe(true);
    fireEvent.change(textarea(), { target: { value: '그 사이에 적은 글' } });
    finish({ id: 100, base64: 'eA==' });
    await screen.findByText('1/3');
    expect(textarea().value).toBe('그 사이에 적은 글');
    expect(button('다음').disabled).toBe(false);
  });

  it('제출에 실패하면 이미지를 남기고, 이미지만 실패하면 글은 전달됐다고 알린다', async () => {
    goToDetail();
    pick('a');
    await screen.findByText('1/3');
    tap('다음');
    await screen.findByText('이대로 제출할까요?');
    respond(502);
    tap('제출하기');
    await screen.findByRole('alert');
    expect(screen.getAllByRole('img')).toHaveLength(1);
    post.mockResolvedValueOnce({ status: 201, data: { ok: true, imagesFailed: 1 } });
    tap('다시 제출하기');
    await screen.findByText('올리지 못한 이미지가 있어요');
    expect(screen.getByText('적은 내용은 잘 전달됐어요.')).toBeTruthy();
  });
});
