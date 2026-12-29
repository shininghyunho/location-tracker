export const MAX_IMAGES = 3;
export const MAX_IMAGE_BYTES = 1_000_000;

const UPLOAD_TIMEOUT_MS = 20_000;
const ASSET_URL = /^https:\/\/github\.com\/user-attachments\/assets\/[\w-]+$/;

// 파일 이름이나 Content-Type은 바꿔 보낼 수 있으므로 파일의 첫 3바이트로 JPG인지 확인한다
const isJpeg = (bytes: Uint8Array) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;

// 하나라도 조건에 맞지 않으면 null
export async function parseImages(entries: (File | string)[]): Promise<ArrayBuffer[] | null> {
  if (entries.length > MAX_IMAGES) return null;
  const images: ArrayBuffer[] = [];
  for (const entry of entries) {
    if (typeof entry === 'string' || entry.size > MAX_IMAGE_BYTES) return null;
    const data = await entry.arrayBuffer();
    if (!isJpeg(new Uint8Array(data, 0, Math.min(3, data.byteLength)))) return null;
    images.push(data);
  }
  return images;
}

// GitHub 공식 도구 gh의 --attach가 쓰는 요청과 같다. API 문서에는 없어 예고 없이 바뀔 수 있다.
// https://github.com/cli/cli/blob/trunk/internal/attachments/client.go
async function uploadImage(data: ArrayBuffer, name: string, repoId: string, token: string): Promise<string | null> {
  const query = new URLSearchParams({ name, content_type: 'image/jpeg', repository_id: repoId });
  try {
    const res = await fetch(`https://uploads.github.com/user-attachments/assets?${query}`, {
      method: 'POST',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/octet-stream',
        'User-Agent': 'location-tracker-report',
      },
      body: data,
      signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
    });
    if (res.ok) {
      const { url } = (await res.json()) as { url?: unknown };
      if (typeof url === 'string' && ASSET_URL.test(url)) return url;
    }
    console.error(`이미지 올리기 응답 ${res.status}`);
  } catch {
    console.error('이미지 올리기 실패');
  }
  return null;
}

// 올리지 못한 이미지는 빼고, 올린 이미지의 주소만 돌려준다
export async function uploadImages(images: ArrayBuffer[], repoId: string, token: string): Promise<string[]> {
  const urls = await Promise.all(images.map((data, i) => uploadImage(data, `report-${i + 1}.jpg`, repoId, token)));
  return urls.filter((url) => url !== null);
}
