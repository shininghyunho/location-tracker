const TEXT = '눌러서 방문한 날과 시간대 보기';

// 글자가 왼쪽부터 차례로 물결친다. 글자마다 나눈 문구는 화면 읽기 프로그램이 끊어 읽으므로 통째로 된 문구를 따로 둔다
export function TapHint() {
  return (
    <span className="mt-2 block rounded-[10px] bg-blue-100 px-2.5 py-2 text-[13px] font-semibold dark:bg-blue-900">
      <span className="sr-only">{TEXT}</span>
      <span aria-hidden="true">
        {[...TEXT].map((ch, i) => (
          <span
            key={i}
            className="inline-block animate-hint-wave whitespace-pre motion-reduce:animate-none"
            style={{ animationDelay: `${i * 45}ms` }}
          >
            {ch}
          </span>
        ))}
      </span>
    </span>
  );
}
