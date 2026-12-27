// releases/latest는 pre-release로 표시한 릴리스를 돌려주지 않는다
const LATEST_URL = 'https://api.github.com/repos/shininghyunho/location-tracker/releases/latest';

export interface Release {
  version: string;
  url: string;
  sha256: string;
}

interface ReleaseResponse {
  tag_name: string;
  assets: { name: string; browser_download_url: string; digest?: string | null }[];
}

export function parseRelease(json: ReleaseResponse): Release {
  const apk = json.assets.find((a) => a.name.endsWith('.apk'));
  if (!apk) throw new Error('릴리스에 APK 파일이 없음');
  if (!apk.digest?.startsWith('sha256:')) throw new Error('APK의 SHA-256 값이 없음');
  return {
    version: json.tag_name.replace(/^v/, ''),
    url: apk.browser_download_url,
    sha256: apk.digest.slice('sha256:'.length),
  };
}

export async function fetchLatestRelease(): Promise<Release> {
  const res = await fetch(LATEST_URL, { cache: 'no-store', signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`GitHub 응답 ${res.status}`);
  return parseRelease((await res.json()) as ReleaseResponse);
}

// 숫자 부분을 먼저 비교하고, 같으면 -beta가 붙은 쪽을 정식 버전보다 낮게 본다
export function isNewer(candidate: string, current: string): boolean {
  const parse = (v: string) => {
    const [core, pre] = v.split('-');
    return [...core.split('.').map(Number), pre ? 0 : 1];
  };
  const a = parse(candidate);
  const b = parse(current);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return false;
}
