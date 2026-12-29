import { t } from '../../i18n';
import { splitHint } from './placeTapHint';

// 글자가 앞에서부터 차례로 물결친다. 글자마다 나눈 문구는 화면 읽기 프로그램이 끊어 읽으므로 통째로 된 문구를 따로 둔다
export function TapHint() {
  const text = t.stats.tapHint;
  const chunks = splitHint(text);
  return (
    <span className="mt-2 block rounded-[10px] bg-blue-100 px-2.5 py-2 text-[13px] font-semibold dark:bg-blue-900">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {chunks.map((chunk, i) => (
          <span
            key={i}
            className="inline-block animate-hint-wave whitespace-pre motion-reduce:animate-none"
            style={{ animationDelay: `${chunks.slice(0, i).join('').length * 45}ms` }}
          >
            {chunk}
          </span>
        ))}
      </span>
    </span>
  );
}
