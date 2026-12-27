import { parseReport, toIssue } from './report';

interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface Env {
  GITHUB_REPO: string;
  GITHUB_TOKEN: string; // wrangler secret으로만 등록한다
  PER_IP: RateLimiter;
  TOTAL: RateLimiter;
}

const MAX_BODY_CHARS = 10_000;

const reply = (status: number, error?: string) =>
  Response.json(error ? { ok: false, error } : { ok: true }, { status });

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (new URL(request.url).pathname !== '/reports') return reply(404, 'not_found');
    if (request.method !== 'POST') return reply(405, 'method_not_allowed');

    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    if (!(await env.PER_IP.limit({ key: ip })).success) return reply(429, 'too_many');

    const text = await request.text();
    if (text.length > MAX_BODY_CHARS) return reply(413, 'too_large');
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      return reply(400, 'invalid');
    }
    const report = parseReport(json);
    if (!report) return reply(400, 'invalid');

    // 잘못된 요청이 전체 횟수를 쓰지 않게 검사를 통과한 뒤에 센다
    if (!(await env.TOTAL.limit({ key: 'all' })).success) return reply(429, 'too_many');

    try {
      const res = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/issues`, {
        method: 'POST',
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${env.GITHUB_TOKEN}`,
          'Content-Type': 'application/json',
          'User-Agent': 'location-tracker-report',
        },
        body: JSON.stringify(toIssue(report)),
      });
      if (res.ok) return reply(201);
      console.error(`GitHub 응답 ${res.status}`);
    } catch {
      console.error('GitHub 연결 실패');
    }
    return reply(502, 'upstream');
  },
};
