import { MAX_IMAGE_BYTES, MAX_IMAGES, parseImages, uploadImages } from './images';
import { parseReport, toIssue } from './report';

interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface Env {
  GITHUB_REPO: string;
  GITHUB_REPO_ID: string; // 이미지를 올릴 때는 저장소를 번호로 지정한다
  GITHUB_TOKEN: string; // wrangler secret으로만 등록한다
  PER_IP: RateLimiter;
  TOTAL: RateLimiter;
}

const MAX_BODY_CHARS = 10_000;
const MAX_FORM_BYTES = MAX_IMAGES * MAX_IMAGE_BYTES + 50_000; // 이미지 + 글과 구분 문자열

const reply = (status: number, error?: string) =>
  Response.json(error ? { ok: false, error } : { ok: true }, { status });

interface Payload {
  text: string;
  images: (File | string)[];
}

// 이미지가 있으면 multipart, 없으면 JSON으로 온다. 이미지 기능이 없는 이전 버전의 앱은 JSON만 보낸다
async function readPayload(request: Request): Promise<Payload | 'too_large' | 'invalid'> {
  if (!request.headers.get('Content-Type')?.startsWith('multipart/form-data')) {
    return { text: await request.text(), images: [] };
  }
  if (Number(request.headers.get('Content-Length') ?? 0) > MAX_FORM_BYTES) return 'too_large';
  try {
    const form = await request.formData();
    const text = form.get('report');
    return typeof text === 'string' ? { text, images: form.getAll('image') } : 'invalid';
  } catch {
    return 'invalid';
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (new URL(request.url).pathname !== '/reports') return reply(404, 'not_found');
    if (request.method !== 'POST') return reply(405, 'method_not_allowed');

    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    if (!(await env.PER_IP.limit({ key: ip })).success) return reply(429, 'too_many');

    const payload = await readPayload(request);
    if (payload === 'too_large') return reply(413, 'too_large');
    if (payload === 'invalid') return reply(400, 'invalid');
    const { text } = payload;
    if (text.length > MAX_BODY_CHARS) return reply(413, 'too_large');
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      return reply(400, 'invalid');
    }
    const report = parseReport(json);
    const images = await parseImages(payload.images);
    if (!report || !images) return reply(400, 'invalid');

    // 잘못된 요청이 전체 횟수를 쓰지 않게 검사를 통과한 뒤에 센다
    if (!(await env.TOTAL.limit({ key: 'all' })).success) return reply(429, 'too_many');

    // 이미지를 올리지 못해도 글은 이슈로 만든다
    const imageUrls = await uploadImages(images, env.GITHUB_REPO_ID, env.GITHUB_TOKEN);
    const imagesFailed = images.length - imageUrls.length;

    try {
      const res = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/issues`, {
        method: 'POST',
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${env.GITHUB_TOKEN}`,
          'Content-Type': 'application/json',
          'User-Agent': 'location-tracker-report',
        },
        body: JSON.stringify(toIssue(report, imageUrls, imagesFailed)),
      });
      if (res.ok) return Response.json({ ok: true, imagesFailed }, { status: 201 });
      console.error(`GitHub 응답 ${res.status}`);
    } catch {
      console.error('GitHub 연결 실패');
    }
    return reply(502, 'upstream');
  },
};
