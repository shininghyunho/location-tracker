import { App as CapApp } from '@capacitor/app';
import { CapacitorHttp } from '@capacitor/core';
import { Device } from '@capacitor/device';
import { appLog } from '../../lib/appLog';
import { getErrorLog } from '../../lib/errorLog';
import type { ReportImage } from './image';

const REPORT_URL = 'https://location-tracker-report.shininghyunho.workers.dev/reports';
const TIMEOUT_MS = 15_000;
const IMAGE_TIMEOUT_MS = 60_000; // 서버가 이미지를 GitHub에 올리는 시간까지 기다린다

// 아래 글자 수와 종류는 서버(server/src/report.ts)가 검사하는 값과 같아야 한다
export const MESSAGE_MAX = 1000;
const APP_VERSION_MAX = 30;
const DEVICE_MAX = 100;
const ERROR_MAX = 300;

export type Category = 'record' | 'button' | 'screen' | 'other';

export const CATEGORIES: { value: Category; label: string; desc: string }[] = [
  { value: 'record', label: '기록이 안 되거나 틀려요', desc: '머문 곳이나 이동이 실제와 달라요' },
  { value: 'button', label: '버튼을 눌러도 안 돼요', desc: '가져오기, 내보내기, 저장 등' },
  { value: 'screen', label: '화면이 이상해요', desc: '글자가 잘리거나 겹쳐 보여요' },
  { value: 'other', label: '그 밖의 문제', desc: '다음 단계에서 직접 적어요' },
];

export interface ReportDraft {
  category: Category | null;
  message: string;
  images: ReportImage[];
}

export const EMPTY_DRAFT: ReportDraft = { category: null, message: '', images: [] };

export interface Report {
  category: Category;
  message: string;
  appVersion: string;
  device: string;
  errors: string[];
}

async function readAppVersion(): Promise<string> {
  try {
    return (await CapApp.getInfo()).version;
  } catch {
    return 'dev'; // 웹 브라우저에서는 앱 버전을 읽을 수 없다
  }
}

async function readDevice(): Promise<string> {
  try {
    const { manufacturer, model, platform, osVersion } = await Device.getInfo();
    return `${manufacturer} ${model}, ${platform === 'android' ? '안드로이드' : platform} ${osVersion}`;
  } catch {
    return '알 수 없음';
  }
}

// 확인 화면에 보여 준 값을 그대로 보내도록, 보낼 내용을 여기서 한 번에 확정한다
export async function buildReport(category: Category, message: string): Promise<Report> {
  const [appVersion, device] = await Promise.all([readAppVersion(), readDevice()]);
  return {
    category,
    message: message.trim(),
    appVersion: appVersion.slice(0, APP_VERSION_MAX),
    device: device.slice(0, DEVICE_MAX),
    errors: getErrorLog().map(({ tag, message: text, count }) =>
      `[${tag}] ${text}${count > 1 ? ` (${count}번)` : ''}`.slice(0, ERROR_MAX),
    ),
  };
}

// images-failed: 신고는 제출했지만 올리지 못한 이미지가 있다
export type SubmitResult = 'ok' | 'images-failed' | 'network' | 'busy' | 'server';

// CapacitorHttp가 multipart로 바꿔 보내는 형식. base64File은 폰에서 원래 파일 내용으로 되돌려 보낸다
function formBody(report: Report, images: ReportImage[]) {
  return {
    headers: { 'Content-Type': 'multipart/form-data' },
    dataType: 'formData' as const,
    data: [
      { key: 'report', type: 'string', value: JSON.stringify(report) },
      ...images.map(({ base64 }, i) => ({
        key: 'image',
        type: 'base64File',
        value: base64,
        contentType: 'image/jpeg',
        fileName: `report-${i + 1}.jpg`,
      })),
    ],
  };
}

// 서버가 CORS를 허용하지 않아 웹 브라우저에서는 항상 실패하고, 앱에서만 제출된다
export async function submitReport(report: Report, images: ReportImage[]): Promise<SubmitResult> {
  const hasImages = images.length > 0;
  let status: number;
  let imagesFailed = 0;
  try {
    const res = await CapacitorHttp.post({
      url: REPORT_URL,
      ...(hasImages ? formBody(report, images) : { headers: { 'Content-Type': 'application/json' }, data: report }),
      connectTimeout: TIMEOUT_MS,
      readTimeout: hasImages ? IMAGE_TIMEOUT_MS : TIMEOUT_MS,
    });
    status = res.status;
    imagesFailed = Number(res.data?.imagesFailed ?? 0);
  } catch {
    return 'network';
  }
  if (status === 201) return imagesFailed > 0 ? 'images-failed' : 'ok';
  appLog('warn', 'report', `신고 제출 실패 ${status}`);
  return status === 429 ? 'busy' : 'server';
}
