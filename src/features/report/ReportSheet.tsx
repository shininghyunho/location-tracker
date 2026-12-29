import { useState } from 'react';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import { BottomSheet } from '../../components/BottomSheet';
import { OptionList } from '../../components/OptionList';
import { slideClass } from '../../lib/slide';
import type { SlideDir } from '../../lib/slide';
import { imageSrc } from './image';
import { ImagePicker } from './ImagePicker';
import { buildReport, CATEGORIES, EMPTY_DRAFT, MESSAGE_MAX, submitReport } from './report';
import type { Report, ReportDraft, SubmitResult } from './report';

interface ReportSheetProps {
  draft: ReportDraft; // 시트를 닫아도 적은 내용이 남도록 부모가 보관한다
  onDraftChange: Dispatch<SetStateAction<ReportDraft>>;
  onClose: () => void;
}

const TITLES = { 1: '어떤 문제인가요?', 2: '자세히 알려주세요', 3: '이대로 제출할까요?' } as const;
type Step = keyof typeof TITLES;

const FAIL_MSG: Record<Exclude<SubmitResult, 'ok' | 'images-failed'>, string> = {
  network: '인터넷 연결을 확인하고 다시 제출해 주세요. 적은 내용은 그대로 있어요.',
  busy: '지금은 신고가 많아요. 1분 뒤에 다시 제출해 주세요. 적은 내용은 그대로 있어요.',
  server: '서버에 문제가 있어요. 잠시 뒤에 다시 제출해 주세요. 적은 내용은 그대로 있어요.',
};

const SUB_BUTTON =
  'flex-1 glass-button glass-press rounded-full py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40';
const MAIN_BUTTON = 'rounded-full bg-blue-600 py-2.5 text-sm font-semibold text-white disabled:opacity-40';
const TEXT = 'break-keep text-sm leading-relaxed text-slate-600 dark:text-slate-300';

function Row({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <dt className="w-16 shrink-0 text-slate-600 dark:text-slate-300">{name}</dt>
      <dd className="min-w-0 whitespace-pre-wrap break-words text-slate-900 dark:text-slate-100">{children}</dd>
    </div>
  );
}

export function ReportSheet({ draft, onDraftChange, onClose }: ReportSheetProps) {
  const [step, setStep] = useState<Step>(1);
  const [slideDir, setSlideDir] = useState<SlideDir>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [addingImages, setAddingImages] = useState(false);

  const moveTo = (next: Step) => {
    setSlideDir(next > step ? 'next' : 'prev');
    setResult(null);
    setStep(next);
  };

  const onConfirm = async () => {
    if (!draft.category) return;
    setReport(await buildReport(draft.category, draft.message));
    moveTo(3);
  };

  const onSubmit = async () => {
    if (!report) return;
    setSubmitting(true);
    setResult(null);
    const res = await submitReport(report, draft.images);
    if (res === 'ok' || res === 'images-failed') onDraftChange(EMPTY_DRAFT);
    setResult(res);
    setSubmitting(false);
  };

  if (result === 'ok' || result === 'images-failed') {
    return (
      <BottomSheet onClose={onClose}>
        <div role="status" className="text-center">
          <div className="mx-auto mb-3 mt-1 flex h-[52px] w-[52px] items-center justify-center rounded-full bg-blue-700/10 text-2xl font-bold text-blue-700 dark:bg-blue-300/15 dark:text-blue-300">
            <span aria-hidden="true">✓</span>
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">신고를 제출했어요</h2>
          <p className={`mt-1.5 ${TEXT}`}>알려주셔서 고마워요. 확인하고 고칠게요.</p>
        </div>
        {result === 'images-failed' && (
          <div className="mt-3.5 break-keep rounded-[18px] bg-amber-100 px-4 py-3 text-sm leading-relaxed text-amber-900 dark:bg-amber-950 dark:text-amber-200">
            <p className="font-semibold">올리지 못한 이미지가 있어요</p>
            <p>적은 내용은 잘 전달됐어요.</p>
          </div>
        )}
        <div className="mt-5 flex">
          <button type="button" onClick={onClose} className={SUB_BUTTON}>
            닫기
          </button>
        </div>
      </BottomSheet>
    );
  }

  return (
    <BottomSheet onClose={onClose}>
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{TITLES[step]}</h2>
        <span className="text-sm text-slate-600 dark:text-slate-400">{step}/3</span>
      </div>

      <div className="overflow-x-hidden">
        {/* key={step}로 remount → 단계가 바뀔 때마다 이동 방향의 slide-in이 한 번 재생된다 */}
        <div key={step} className={slideClass(slideDir)}>
          {step === 1 && (
            <OptionList
              options={CATEGORIES}
              value={draft.category}
              onSelect={(category) => onDraftChange({ ...draft, category })}
            />
          )}

          {step === 2 && (
            <>
              <p className={`mt-1.5 ${TEXT}`}>무엇을 눌렀고, 어떻게 됐는지 적어 주세요.</p>
              <textarea
                aria-label="자세한 내용"
                value={draft.message}
                maxLength={MESSAGE_MAX}
                onChange={(e) => onDraftChange({ ...draft, message: e.target.value })}
                className="glass-button mt-2.5 block h-32 w-full resize-none outline-offset-[-2px] rounded-[18px] px-4 py-3 text-sm leading-relaxed text-slate-900 dark:text-slate-100"
              />
              <ImagePicker
                images={draft.images}
                busy={addingImages}
                onBusyChange={setAddingImages}
                // 이미지를 바꾸는 동안 적은 글이 지워지지 않게 최신 값에 더한다
                onAdd={(images) => onDraftChange((prev) => ({ ...prev, images: [...prev.images, ...images] }))}
                onRemove={(id) =>
                  onDraftChange((prev) => ({ ...prev, images: prev.images.filter((image) => image.id !== id) }))
                }
              />
              <p className={`mt-2.5 ${TEXT}`}>
                신고 내용과 이미지는 누구나 볼 수 있어요. 집 주소나 이름은 적지 마세요. 적지 않고 넘어가도 돼요.
              </p>
            </>
          )}

          {step === 3 && report && (
            <>
              <p className={`mt-1.5 ${TEXT}`}>아래 내용이 GitHub에 공개돼요. 로그인은 필요 없어요.</p>
              <dl className="glass-button mt-2.5 max-h-[40vh] space-y-1 overflow-y-auto overscroll-contain rounded-[18px] p-3.5 text-sm leading-relaxed">
                <Row name="문제">{CATEGORIES.find((c) => c.value === report.category)?.label}</Row>
                <Row name="내용">{report.message || '(적지 않음)'}</Row>
                {draft.images.length > 0 && (
                  <Row name="이미지">
                    <span className="flex gap-2 py-1">
                      {draft.images.map((image, i) => (
                        <img
                          key={image.id}
                          src={imageSrc(image)}
                          alt={`첨부 이미지 ${i + 1}`}
                          className="h-14 w-14 rounded-xl object-cover ring-1 ring-slate-900/15 dark:ring-white/20"
                        />
                      ))}
                    </span>
                  </Row>
                )}
                <Row name="앱 버전">{report.appVersion}</Row>
                <Row name="폰">{report.device}</Row>
                <Row name="오류 기록">{report.errors.join('\n') || '(없음)'}</Row>
              </dl>
              <p className="mt-3 break-keep text-sm leading-relaxed text-emerald-700 dark:text-emerald-300">
                좌표, 장소 이름, 방문 시각은 자동으로 넣지 않아요.
              </p>
              {result && (
                <div
                  role="alert"
                  className="mt-3 break-keep rounded-[18px] bg-red-100 px-4 py-3 text-sm leading-relaxed text-red-700 dark:bg-red-950 dark:text-red-300"
                >
                  <p className="font-semibold">제출하지 못했어요</p>
                  <p>{FAIL_MSG[result]}</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <div className="mt-5 flex gap-2">
        {step === 1 && (
          <>
            <button type="button" onClick={onClose} className={SUB_BUTTON}>
              닫기
            </button>
            <button
              type="button"
              onClick={() => moveTo(2)}
              disabled={!draft.category}
              className={`flex-1 ${MAIN_BUTTON}`}
            >
              다음
            </button>
          </>
        )}
        {step === 2 && (
          <>
            <button type="button" onClick={() => moveTo(1)} disabled={addingImages} className={SUB_BUTTON}>
              이전
            </button>
            <button type="button" onClick={() => void onConfirm()} disabled={addingImages} className={`flex-1 ${MAIN_BUTTON}`}>
              다음
            </button>
          </>
        )}
        {step === 3 && (
          <>
            <button type="button" onClick={() => moveTo(2)} disabled={submitting} className={SUB_BUTTON}>
              이전
            </button>
            <button
              type="button"
              onClick={() => void onSubmit()}
              disabled={submitting}
              className={`flex-[2] ${MAIN_BUTTON}`}
            >
              {submitting ? '제출하는 중…' : result ? '다시 제출하기' : '제출하기'}
            </button>
          </>
        )}
      </div>
    </BottomSheet>
  );
}
