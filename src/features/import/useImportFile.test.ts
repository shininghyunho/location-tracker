// @vitest-environment jsdom
import type { ChangeEvent } from 'react';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useImportFile } from './useImportFile';

const EMPTY =
  '이 파일에는 위치 기록이 없어요. 구글 지도의 내 타임라인에 기록이 있는지 확인한 뒤 다시 내보내 주세요.';
const BAD_FORMAT = '가져오기 실패 — 파일 형식을 확인해주세요';

beforeEach(() => {
  window.alert = vi.fn();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(cleanup);

// 파일 내용을 실제 가져오기 코드에 넣고, 사용자에게 보인 안내를 확인한다
it.each([
  ['이슈 #46에 첨부된 파일', '{ "rawSignals": [], "userLocationProfile": {} }', EMPTY],
  ['모든 목록이 빈 타임라인', '{ "semanticSegments": [], "rawSignals": [] }', EMPTY],
  ['타임라인이 아닌 JSON', '{ "hello": 1 }', BAD_FORMAT],
  ['목록 자리에 다른 값이 있는 JSON', '{ "rawSignals": {} }', BAD_FORMAT],
  ['항목은 있지만 읽을 수 없는 타임라인', '{ "semanticSegments": [{ "unknown": 1 }], "rawSignals": [] }', BAD_FORMAT],
  ['내용이 null인 JSON', 'null', BAD_FORMAT],
  ['JSON이 아닌 파일', 'hello', BAD_FORMAT],
])('%s', async (_, content, message) => {
  const onImported = vi.fn();
  const { result } = renderHook(() => useImportFile(onImported));
  const file = { text: async () => content } as File;
  await act(() =>
    result.current.onImportFile({
      target: { files: [file], value: '' },
    } as unknown as ChangeEvent<HTMLInputElement>),
  );
  expect(window.alert).toHaveBeenCalledExactlyOnceWith(message);
  expect(onImported).not.toHaveBeenCalled();
  expect(result.current.importing).toBeNull();
});
