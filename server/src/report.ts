export const MAX_BODY_CHARS = 10_000;

export const CATEGORIES = {
  record: '기록이 안 되거나 틀려요',
  button: '버튼을 눌러도 안 돼요',
  screen: '화면이 이상해요',
  other: '그 밖의 문제',
} as const;

export interface Report {
  category: keyof typeof CATEGORIES;
  message: string;
  appVersion: string;
  device: string;
  errors: string[];
}

const isText = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max;

// 앱이 아닌 곳에서도 요청할 수 있으므로 모든 값을 검사하고, 정해진 항목만 꺼낸다
export function parseReport(input: unknown): Report | null {
  if (typeof input !== 'object' || input === null) return null;
  const { category, message, appVersion, device, errors } = input as Record<string, unknown>;
  if (typeof category !== 'string' || !Object.hasOwn(CATEGORIES, category)) return null;
  if (!isText(message, 1000) || !isText(appVersion, 30) || !isText(device, 100)) return null;
  if (!Array.isArray(errors) || errors.length > 20 || !errors.every((e) => isText(e, 300))) return null;
  return { category: category as Report['category'], message, appVersion, device, errors };
}

// 코드 블록 안에서는 링크와 @이름이 동작하지 않는다.
// 내용에 있는 `보다 하나 더 길게 감싸야 내용이 블록을 끝내지 못한다
function codeBlock(text: string): string {
  const longest = Math.max(2, ...(text.match(/`+/g) ?? []).map((run) => run.length));
  const fence = '`'.repeat(longest + 1);
  return `${fence}text\n${text}\n${fence}`;
}

function imageSection(urls: string[], failed: number): string[] {
  if (urls.length + failed === 0) return [];
  const lines = urls.map((url, i) => `![첨부 이미지 ${i + 1}](${url})`);
  if (failed > 0) lines.push(`(이미지 ${failed}장은 올리지 못함)`);
  return [`## 이미지\n\n${lines.join('\n\n')}`];
}

export function toIssue(report: Report, imageUrls: string[] = [], imagesFailed = 0) {
  const env = `앱 버전: ${report.appVersion}\n폰: ${report.device}`;
  return {
    title: `[신고] ${CATEGORIES[report.category]}`,
    body: [
      '앱에서 익명으로 제출한 신고입니다.',
      `## 내용\n\n${codeBlock(report.message.trim() || '(적지 않음)')}`,
      ...imageSection(imageUrls, imagesFailed),
      `## 앱과 폰\n\n${codeBlock(env)}`,
      `## 최근 오류 기록\n\n${codeBlock(report.errors.join('\n') || '(없음)')}`,
    ].join('\n\n'),
    labels: ['user-report'],
  };
}
