import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appLog } from './appLog';
import { getErrorLog, recordError, redact } from './errorLog';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  });
  for (const level of ['info', 'warn', 'error'] as const) {
    vi.spyOn(console, level).mockImplementation(() => {});
  }
});

describe('redact', () => {
  it.each([
    ['좌표', '저장 실패: 37.566535, 126.977969', '저장 실패: #, #'],
    ['시각', '실패 2026-12-28T09:30:15.000Z', '실패 #Z'],
    ['긴 숫자', '실패 1798412288000', '실패 #'],
    ['따옴표 안의 이름', "저장 실패: '우리집'", '저장 실패: …'],
    [
      '따옴표가 겹친 JSON 조각',
      `SyntaxError: Unexpected token 'a', "{"label":"우리집","lat":37.5" is not valid JSON`,
      'SyntaxError: Unexpected token …',
    ],
    ['닫히지 않은 JSON', '실패 {"label":우리집', '실패 …'],
  ])('%s를 지운다', (_, input, expected) => {
    expect(redact(input)).toBe(expected);
  });

  it('오류 코드와 일반 문장은 남긴다', () => {
    expect(redact("Error: can't open file")).toBe("Error: can't open file");
    expect(redact('위치 오류 코드 408')).toBe('위치 오류 코드 408');
  });

  it('200자를 넘으면 자른다', () => {
    expect(redact('가'.repeat(300))).toHaveLength(200);
  });
});

describe('recordError', () => {
  it('같은 오류는 합쳐서 횟수를 세고 맨 앞으로 옮긴다', () => {
    recordError('error', 'backup', '실패');
    recordError('warn', 'update', '확인 실패');
    recordError('error', 'backup', '실패');
    expect(getErrorLog()).toEqual([
      { level: 'error', tag: 'backup', message: '실패', count: 2 },
      { level: 'warn', tag: 'update', message: '확인 실패', count: 1 },
    ]);
  });

  it('최근 20건만 남긴다', () => {
    for (let i = 0; i < 25; i++) recordError('error', 'tag', `오류 ${i}`);
    expect(getErrorLog()).toHaveLength(20);
    expect(getErrorLog()[0].message).toBe('오류 24');
  });

  it('저장된 값이 깨져 있어도 새로 기록한다', () => {
    store.set('errorLog', '{깨짐');
    recordError('error', 'backup', '실패');
    expect(getErrorLog()).toHaveLength(1);
  });
});

describe('appLog', () => {
  it('경고와 오류만 폰에 남긴다', () => {
    appLog('info', 'collector', '수집 중지');
    appLog('warn', 'update', '확인 실패');
    appLog('error', 'backup', '실패');
    expect(getErrorLog().map((e) => e.tag)).toEqual(['backup', 'update']);
  });

  it('저장에 실패해도 throw하지 않는다', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    });
    expect(() => appLog('error', 'backup', '실패')).not.toThrow();
  });
});
