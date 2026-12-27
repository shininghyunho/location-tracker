import { describe, expect, it } from 'vitest';
import { isNewer, parseRelease } from './release';

describe('isNewer', () => {
  it.each([
    ['0.4.1-beta', '0.4.0-beta', true],
    ['0.10.0-beta', '0.9.0-beta', true],
    ['1.0.0', '1.0.0-beta', true],
    ['0.4.0-beta', '0.4.0-beta', false],
    ['0.3.0-beta', '0.4.0-beta', false],
    ['1.0.0-beta', '1.0.0', false],
  ])('%s > %s → %s', (candidate, current, expected) => {
    expect(isNewer(candidate, current)).toBe(expected);
  });
});

describe('parseRelease', () => {
  const apk = { name: 'app.apk', browser_download_url: 'https://example.com/app.apk', digest: 'sha256:abc' };

  it('태그의 v를 떼고 APK 주소와 해시를 꺼낸다', () => {
    const other = { name: 'notes.txt', browser_download_url: 'https://example.com/notes.txt' };
    expect(parseRelease({ tag_name: 'v0.5.0-beta', assets: [other, apk] })).toEqual({
      version: '0.5.0-beta',
      url: 'https://example.com/app.apk',
      sha256: 'abc',
    });
  });

  it('APK나 해시가 없으면 실패한다', () => {
    expect(() => parseRelease({ tag_name: 'v1.0.0', assets: [] })).toThrow();
    expect(() => parseRelease({ tag_name: 'v1.0.0', assets: [{ ...apk, digest: null }] })).toThrow();
  });
});
