// 아직 써 보지 않은 기능을 알리는 빨간 점. 글자 바로 옆에 둔다.
// label은 화면 읽기 프로그램용 설명이고, 버튼의 aria-label에 설명이 있으면 생략한다
export function RedDot({ label, className = '' }: { label?: string; className?: string }) {
  return (
    <>
      <span
        className={`block h-[9px] w-[9px] shrink-0 rounded-full bg-red-500 ${className}`}
        aria-hidden="true"
      />
      {/* 앞의 공백이 없으면 이름과 설명이 한 단어처럼 이어져 읽힌다 */}
      {label && ' '}
      {label && <span className="sr-only">({label})</span>}
    </>
  );
}
