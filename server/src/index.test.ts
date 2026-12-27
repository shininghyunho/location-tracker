import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import worker from './index';
import type { Env } from './index';
import { toIssue } from './report';
import type { Report } from './report';

const report: Report = {
  category: 'button',
  message: '내보내기를 누르면 아무 반응이 없어요.',
  appVersion: '0.10.0-beta',
  device: '갤럭시 S24, 안드로이드 16',
  errors: ['[backup] 실패 (2번)'],
};

const github = vi.fn<typeof fetch>();
const allow = { limit: async () => ({ success: true }) };
const block = { limit: async () => ({ success: false }) };
const env: Env = { GITHUB_REPO: 'owner/repo', GITHUB_TOKEN: 'secret', PER_IP: allow, TOTAL: allow };

const post = (body: unknown, overrides: Partial<Env> = {}) =>
  worker.fetch(
    new Request('https://report.example/reports', {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
    { ...env, ...overrides },
  );

beforeEach(() => {
  github.mockReset().mockResolvedValue(new Response('{}', { status: 201 }));
  vi.stubGlobal('fetch', github);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.unstubAllGlobals());

describe('신고 받기', () => {
  it('정해진 저장소에 user-report 라벨로 이슈를 만든다', async () => {
    expect((await post(report)).status).toBe(201);
    const [url, init] = github.mock.calls[0];
    expect(url).toBe('https://api.github.com/repos/owner/repo/issues');
    const issue = JSON.parse(init!.body as string);
    expect(issue.title).toBe('[신고] 버튼을 눌러도 안 돼요');
    expect(issue.labels).toEqual(['user-report']);
    expect(issue.body).toContain(report.message);
  });

  it.each([
    ['JSON이 아님', '{깨짐'],
    ['null', null],
    ['없는 종류', { ...report, category: 'toString' }],
    ['너무 긴 글', { ...report, message: '가'.repeat(1001) }],
    ['글이 아닌 값', { ...report, device: 1 }],
    ['너무 많은 오류', { ...report, errors: Array(21).fill('오류') }],
  ])('잘못된 요청은 거절한다: %s', async (_, body) => {
    expect((await post(body)).status).toBe(400);
    expect(github).not.toHaveBeenCalled();
  });

  it('너무 큰 요청은 거절한다', async () => {
    expect((await post('가'.repeat(10_001))).status).toBe(413);
    expect(github).not.toHaveBeenCalled();
  });

  it.each([
    ['한 사람', { PER_IP: block }],
    ['전체', { TOTAL: block }],
  ])('%s 요청 횟수를 넘으면 거절한다', async (_, limits) => {
    expect((await post(report, limits)).status).toBe(429);
    expect(github).not.toHaveBeenCalled();
  });

  it('GitHub이 실패하면 502를 돌려주고 GitHub의 응답 내용은 넘기지 않는다', async () => {
    github.mockResolvedValue(new Response('Bad credentials', { status: 401 }));
    const res = await post(report);
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ ok: false, error: 'upstream' });

    github.mockRejectedValue(new Error('network'));
    expect((await post(report)).status).toBe(502);
  });

  it('다른 주소와 방식은 받지 않는다', async () => {
    const get = (path: string) => worker.fetch(new Request(`https://report.example${path}`), env);
    expect((await get('/')).status).toBe(404);
    expect((await get('/reports')).status).toBe(405);
  });
});

describe('toIssue', () => {
  it('내용에 있는 백틱으로 코드 블록을 끝낼 수 없다', () => {
    const { body } = toIssue({ ...report, message: '```\n@someone\n```' });
    expect(body).toContain('````text\n```\n@someone\n```\n````');
  });

  it('비어 있는 내용과 오류 기록을 표시한다', () => {
    const { body } = toIssue({ ...report, message: ' ', errors: [] });
    expect(body).toContain('(적지 않음)');
    expect(body).toContain('(없음)');
  });
});
