import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { IMAGE_TYPES, imageSrc, MAX_IMAGES, toReportImage } from './image';
import type { ReportImage } from './image';

interface ImagePickerProps {
  images: ReportImage[];
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  onAdd: (images: ReportImage[]) => void;
  onRemove: (id: number) => void;
}

const SLOT = 'h-[104px] rounded-[14px]';

// 칸 3개를 항상 보여주고, 첫 번째 빈 칸을 추가 버튼으로 쓴다
export function ImagePicker({ images, busy, onBusyChange, onAdd, onRemove }: ImagePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const room = MAX_IMAGES - images.length;

  const onPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = ''; // 뺀 이미지를 다시 골라도 change가 발생하게 비운다
    if (files.length === 0) return;
    onBusyChange(true);
    const picked = files.slice(0, room);
    const added: ReportImage[] = [];
    // 큰 사진 여러 장을 한꺼번에 펼치면 메모리를 많이 써서 한 장씩 바꾼다
    for (const file of picked) {
      const image = await toReportImage(file);
      if (image) added.push(image);
    }
    onAdd(added);
    if (added.length < picked.length) setNotice('추가하지 못한 이미지가 있어요. PNG, JPG, WebP만 넣을 수 있어요.');
    else if (files.length > room) setNotice(`이미지는 ${MAX_IMAGES}장까지 넣을 수 있어요.`);
    else setNotice(null);
    onBusyChange(false);
  };

  return (
    <div className="mt-3">
      <div className="flex justify-between text-sm">
        <span className="font-semibold text-slate-900 dark:text-slate-100">이미지 (선택)</span>
        <span className="font-semibold text-slate-600 dark:text-slate-300">
          {images.length}/{MAX_IMAGES}
        </span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {images.map((image, i) => (
          <div key={image.id} className={`relative overflow-hidden ring-1 ring-slate-900/15 dark:ring-white/20 ${SLOT}`}>
            <img src={imageSrc(image)} alt={`첨부 이미지 ${i + 1}`} className="h-full w-full object-cover" />
            <button
              type="button"
              aria-label={`이미지 ${i + 1} 빼기`}
              onClick={() => {
                setNotice(null);
                onRemove(image.id);
              }}
              className="absolute right-0 top-0 flex h-11 w-11 items-start justify-end p-1.5"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-white">
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </span>
            </button>
          </div>
        ))}
        {room > 0 && (
          <button
            type="button"
            aria-label="이미지 추가"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className={`glass-press flex flex-col items-center justify-center gap-1 border-[1.5px] border-dashed border-slate-500 text-sm font-semibold text-blue-700 disabled:opacity-60 dark:border-slate-400 dark:text-blue-300 ${SLOT}`}
          >
            {busy ? (
              '넣는 중…'
            ) : (
              <>
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                추가
              </>
            )}
          </button>
        )}
        {Array.from({ length: Math.max(0, room - 1) }, (_, i) => (
          <div key={`empty-${i}`} className={`bg-slate-900/5 dark:bg-white/5 ${SLOT}`} />
        ))}
      </div>
      <input
        ref={inputRef}
        type="file"
        aria-label="이미지 파일"
        accept={IMAGE_TYPES.join(',')}
        multiple
        className="hidden"
        onChange={(e) => void onPick(e)}
      />
      {notice && (
        <p role="status" className="mt-2 break-keep text-sm leading-relaxed text-red-700 dark:text-red-300">
          {notice}
        </p>
      )}
    </div>
  );
}
