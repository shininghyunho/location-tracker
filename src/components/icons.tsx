function Chevron({ d }: { d: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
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

export const ChevronLeft = () => <Chevron d="M14.5 6l-6 6 6 6" />;
export const ChevronRight = () => <Chevron d="M9.5 6l6 6-6 6" />;
export const ChevronDown = () => <Chevron d="M6 9.5l6 6 6-6" />;
