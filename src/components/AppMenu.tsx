import type { Overlay } from '../lib/overlay';

export interface AppMenuProps {
  overlay: Overlay;
  onOverlayChange: (o: Overlay) => void;
  importing: boolean;
  importHint: { show: boolean; dismiss: () => void };
}

// 헤더 오른쪽 끝의 메뉴 버튼과, 누르면 펼쳐지는 항목 목록
export function AppMenu({ overlay, onOverlayChange, importing, importHint }: AppMenuProps) {
  return (
    <div className="relative">
      <button
        type="button"
        aria-label={importHint.show ? '메뉴 (가져오기 안내 있음)' : '메뉴'}
        onClick={() => onOverlayChange(overlay === 'menu' ? null : 'menu')}
        className="glass glass-press relative flex h-10 w-10 items-center justify-center rounded-full"
      >
        {importHint.show && (
          <span className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full bg-red-500" aria-hidden="true" />
        )}
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
          <circle cx="16" cy="7" r="2.6" />
          <circle cx="8" cy="17" r="2.6" />
        </svg>
      </button>
      {overlay === 'menu' && (
        <>
          {/* 지도(leaflet z-index ~1000)보다 위 — 바깥 탭으로 닫기 */}
          <div className="fixed inset-0 z-[1040]" onClick={() => onOverlayChange(null)} />
          <div className="absolute right-0 z-[1050] mt-2 w-40 rounded-[22px] p-2 glass-panel">
            <button
              type="button"
              onClick={() => {
                importHint.dismiss();
                onOverlayChange('importGuide');
              }}
              disabled={importing}
              className="glass-press flex w-full items-center justify-between rounded-[14px] px-3 py-2.5 text-left text-sm disabled:opacity-40"
            >
              {importing ? '가져오는 중…' : '가져오기'}
              {importHint.show && (
                <span className="h-2.5 w-2.5 rounded-full bg-red-500" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onOverlayChange('backup')}
              className="glass-press block w-full rounded-[14px] px-3 py-2.5 text-left text-sm"
            >
              내보내기
            </button>
            <button
              type="button"
              onClick={() => onOverlayChange('storage')}
              className="glass-press block w-full rounded-[14px] px-3 py-2.5 text-left text-sm"
            >
              저장 용량
            </button>
            <button
              type="button"
              onClick={() => onOverlayChange('theme')}
              className="glass-press block w-full rounded-[14px] px-3 py-2.5 text-left text-sm"
            >
              테마
            </button>
            <button
              type="button"
              onClick={() => onOverlayChange('about')}
              className="glass-press block w-full rounded-[14px] px-3 py-2.5 text-left text-sm"
            >
              앱 정보
            </button>
          </div>
        </>
      )}
    </div>
  );
}
