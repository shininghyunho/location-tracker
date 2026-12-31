import { median } from '../../lib/median';

// p95는 잰 값의 95%가 이 값 이하가 되는 가장 작은 값이다. 20번보다 적게 재면 가장 느린 값과 같다
export function summarize(ms: number[]) {
  const sorted = [...ms].sort((a, b) => a - b);
  return {
    runs: ms.length,
    medianMs: median(ms),
    p95Ms: sorted[Math.ceil(sorted.length * 0.95) - 1],
  };
}

export async function time(job: () => unknown): Promise<number> {
  const start = performance.now();
  await job();
  return performance.now() - start;
}

export async function repeat(runs: number, job: (i: number) => unknown, reset?: () => Promise<unknown>) {
  const ms: number[] = [];
  for (let i = 0; i < runs; i++) {
    ms.push(await time(() => job(i)));
    await reset?.();
  }
  return summarize(ms);
}
