function Chevron({ d, className = '' }: { d: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-5 w-5 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

// 이전·다음 방향이므로 오른쪽에서 왼쪽으로 쓰는 언어에서는 좌우를 뒤집는다
export const ChevronLeft = () => <Chevron d="M14.5 6l-6 6 6 6" className="rtl:-scale-x-100" />;
export const ChevronRight = () => <Chevron d="M9.5 6l6 6-6 6" className="rtl:-scale-x-100" />;
export const ChevronDown = () => <Chevron d="M6 9.5l6 6 6-6" />;

export const Exclamation = () => (
  <svg
    viewBox="0 0 24 24"
    className="h-4 w-4 shrink-0"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9.5" />
    <path d="M12 7.5V13M12 16.5h.01" />
  </svg>
);
