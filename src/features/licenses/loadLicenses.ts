export interface Library {
  name: string;
  version: string;
  license: string;
  text: string;
}

interface WebLicense {
  name: string;
  version: string;
  identifier: string;
  text: string;
}

// 같은 전문이 여러 번 나와서 texts에 한 번만 담고, 라이브러리는 그 번호를 가리킨다
interface AndroidLicenses {
  libraries: { name: string; version: string; license: string; text: number }[];
  texts: string[];
}

export function mergeLicenses(web: WebLicense[], android: AndroidLicenses | null): Library[] {
  const all: Library[] = web.map(({ identifier, ...l }) => ({ ...l, license: identifier }));
  for (const l of android?.libraries ?? []) {
    // Capacitor 플러그인은 웹과 안드로이드 양쪽 목록에 있다
    if (!web.some((w) => w.name === l.name && w.version === l.version)) {
      all.push({ ...l, text: android!.texts[l.text] });
    }
  }
  return all.sort((a, b) => a.name.localeCompare(b.name));
}

async function readJson<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json() as Promise<T>;
}

// 두 파일 모두 빌드할 때 만들어져 앱 안에 들어 있다(ADR-025). 인터넷은 쓰지 않는다
export async function loadLicenses(isAndroid: boolean): Promise<Library[]> {
  const [web, android] = await Promise.all([
    readJson<WebLicense[]>('/licenses.json'),
    isAndroid ? readJson<AndroidLicenses>('/licenses-android.json') : null,
  ]);
  return mergeLicenses(web, android);
}
