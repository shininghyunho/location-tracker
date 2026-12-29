import type { ReactNode } from 'react';
import { t } from '../i18n';

interface BottomSheetProps {
  onClose: () => void; // 배경 탭 닫기 — 시트 내부 탭은 전파를 막아 닫히지 않는다
  compact?: boolean; // 달력 그리드·라벨 입력처럼 폭이 필요한 시트는 p-4
  title?: string;
  step?: string; // 제목 오른쪽의 단계 표시 (예: '1/3')
  closeButton?: boolean; // 맨 아래에 '닫기' 버튼을 넣는다. 다른 버튼과 나란히 놓는 시트는 직접 만든다
  children: ReactNode;
}

export function BottomSheet({ onClose, compact, title, step, closeButton, children }: BottomSheetProps) {
  const heading = title && (
    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{title}</h2>
  );
  return (
    <div
      className="fixed inset-0 z-overlay flex flex-col justify-end bg-black/25 p-2 dark:bg-black/45"
      onClick={onClose}
    >
      <div
        className={`glass-panel mx-auto max-h-full w-full max-w-[30rem] overflow-y-auto overscroll-contain rounded-[30px] ${compact ? 'p-4' : 'p-5'}`}
        onClick={(e) => e.stopPropagation()}
      >
        {step ? (
          <div className="flex items-baseline justify-between">
            {heading}
            <span className="text-sm text-slate-600 dark:text-slate-400">{step}</span>
          </div>
        ) : (
          heading
        )}
        {children}
        {closeButton && (
          <button
            type="button"
            onClick={onClose}
            className="mt-5 w-full glass-button glass-press rounded-full py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
          >
            {t.common.close}
          </button>
        )}
      </div>
    </div>
  );
}
