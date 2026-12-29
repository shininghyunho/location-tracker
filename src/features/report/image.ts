// 아래 장수와 용량은 서버(server/src/images.ts)가 검사하는 값과 같아야 한다
export const MAX_IMAGES = 3;
export const MAX_IMAGE_BYTES = 1_000_000;
export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

const MAX_SIDE = 2000;

export interface ReportImage {
  id: number;
  base64: string; // JPG 파일 내용
}

export const imageSrc = (image: ReportImage) => `data:image/jpeg;base64,${image.base64}`;

let nextId = 1;

function readBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function drawJpeg(bitmap: ImageBitmap, side: number, quality: number): Promise<Blob | null> {
  const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve(null);
  // JPG에는 투명한 부분이 없어 그대로 그리면 검게 나온다
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
}

// 화면의 점만 새로 그려 JPG로 만들므로 사진 파일에 있던 촬영 위치와 시각은 남지 않는다.
// 1MB를 넘으면 화질을 먼저 낮추고, 그래도 크면 크기를 줄인다. 이미지로 읽을 수 없으면 null
export async function toReportImage(file: File): Promise<ReportImage | null> {
  if (!IMAGE_TYPES.includes(file.type)) return null;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return null;
  }
  try {
    for (let side = MAX_SIDE; side >= 500; side /= 2) {
      for (const quality of [0.85, 0.7, 0.5]) {
        const blob = await drawJpeg(bitmap, side, quality);
        if (blob && blob.size <= MAX_IMAGE_BYTES) return { id: nextId++, base64: await readBase64(blob) };
      }
    }
    return null;
  } catch {
    return null;
  } finally {
    bitmap.close();
  }
}
