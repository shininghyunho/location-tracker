import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import worker from './index';
import type { Env } from './index';
import { MAX_IMAGE_BYTES } from './images';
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
const env: Env = { GITHUB_REPO: 'owner/repo', GITHUB_REPO_ID: '42', GITHUB_TOKEN: 'secret', PER_IP: allow, TOTAL: allow };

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

describe('이미지 첨부', () => {
  const ASSET = 'https://github.com/user-attachments/assets/';
  const jpeg = (size = 10) => {
    const bytes = new Uint8Array(size);
    bytes.set([0xff, 0xd8, 0xff]);
    return new File([bytes], 'a.jpg', { type: 'image/jpeg' });
  };
  const postForm = (images: (File | string)[], headers?: HeadersInit) => {
    const form = new FormData();
    form.append('report', JSON.stringify(report));
    images.forEach((image) => form.append('image', image));
    return worker.fetch(new Request('https://report.example/reports', { method: 'POST', body: form, headers }), env);
  };
  const isUpload = (url: unknown) => String(url).startsWith('https://uploads.github.com/');
  const issueBody = () => JSON.parse(github.mock.calls.find(([url]) => !isUpload(url))![1]!.body as string).body;

  it('이미지를 GitHub에 올리고 이슈 본문에 순서대로 넣는다', async () => {
    let n = 0;
    github.mockImplementation(async (url) =>
      isUpload(url) ? Response.json({ url: `${ASSET}id-${++n}` }, { status: 201 }) : new Response('{}', { status: 201 }),
    );
    const res = await postForm([jpeg(), jpeg(MAX_IMAGE_BYTES), jpeg()]);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ ok: true, imagesFailed: 0 });
    expect(String(github.mock.calls[0][0])).toContain('content_type=image%2Fjpeg&repository_id=42');
    expect(issueBody()).toContain(`![첨부 이미지 1](${ASSET}id-1)\n\n![첨부 이미지 2](${ASSET}id-2)\n\n![첨부 이미지 3](${ASSET}id-3)`);
  });

  it.each([
    ['거절', async () => new Response('', { status: 404 })],
    ['연결 실패', async () => Promise.reject(new Error('network'))],
    ['다른 주소를 돌려줌', async () => Response.json({ url: 'https://evil.example/a.png' }, { status: 201 })],
  ])('이미지를 올리지 못해도 글은 이슈로 만들고 알린다: %s', async (_, upload) => {
    github.mockImplementation(async (url) => (isUpload(url) ? upload() : new Response('{}', { status: 201 })));
    const res = await postForm([jpeg()]);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ ok: true, imagesFailed: 1 });
    expect(issueBody()).toContain('(이미지 1장은 올리지 못함)');
    expect(issueBody()).not.toContain('evil');
  });

  it.each([
    ['4장', [jpeg(), jpeg(), jpeg(), jpeg()]],
    ['1MB 넘음', [jpeg(MAX_IMAGE_BYTES + 1)]],
    ['JPG가 아님', [new File(['<svg/>'], 'a.jpg', { type: 'image/jpeg' })]],
    ['빈 파일', [new File([], 'a.jpg', { type: 'image/jpeg' })]],
    ['파일이 아님', ['글자']],
  ])('조건에 맞지 않는 이미지는 거절한다: %s', async (_, images) => {
    expect((await postForm(images)).status).toBe(400);
    expect(github).not.toHaveBeenCalled();
  });

  it('너무 큰 묶음은 읽기 전에 거절한다', async () => {
    expect((await postForm([jpeg()], { 'Content-Length': '9999999' })).status).toBe(413);
    expect(github).not.toHaveBeenCalled();
  });
});

describe('toIssue', () => {
  it('이미지가 없으면 이미지 항목을 넣지 않는다', () => {
    expect(toIssue(report).body).not.toContain('## 이미지');
  });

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
