import { useState } from 'react';
import { SelectionMarker } from '../../components/SelectionMarker';
import { fmt, isRtl, t } from '../../i18n';
import { fmtMonthName } from '../../lib/date';

const WIDTH = 312;
const LEFT = 32;
const BASE = 142;
const PLOT_H = 124;
const BAR_W = 8;

const km = (m: number) => Math.round(m / 1000);

// 눈금이 2~4개가 되도록 1·2·5 단위로 고른다
function tickStep(max: number): number {
  const pow = 10 ** Math.floor(Math.log10(max));
  return [0.2, 0.5, 1, 2, 5].map((n) => n * pow).find((step) => max / step <= 4) ?? pow;
}

interface Props {
  year: number;
  monthlyM: number[];
  prevMonthlyM: number[] | null;
}

export function MonthlyDistanceChart({ year, monthlyM, prevMonthlyM }: Props) {
  const [selected, setSelected] = useState<number | null>(null);
  const cur = monthlyM.map(km);
  const prev = prevMonthlyM?.map(km) ?? null;
  const max = Math.max(1, ...cur, ...(prev ?? []));
  const step = Math.max(1, tickStep(max));
  const ticks = Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step);
  const slot = (WIDTH - LEFT) / 12;
  // 왼쪽을 기준으로 정한 x를, 오른쪽에서 왼쪽으로 쓰는 언어에서는 뒤집는다. w는 그 자리에 그릴 것의 폭
  const flip = (x: number, w = 0) => (isRtl() ? WIDTH - x - w : x);
  const y = (v: number) => BASE - (v / max) * PLOT_H;

  // 위쪽 모서리만 둥근 막대 — 바닥은 기준선에 붙는다
  const bar = (x: number, v: number, className: string) => {
    if (v === 0) return null;
    const r = Math.min(4, BASE - y(v));
    return (
      <path
        className={className}
        d={`M${flip(x, BAR_W)} ${BASE}V${y(v) + r}q0 ${-r} ${r} ${-r}h${BAR_W - 2 * r}q${r} 0 ${r} ${r}V${BASE}z`}
      />
    );
  };

  const maxIdx = cur.indexOf(Math.max(...cur));
  const valueText = (v: number) => (selected === null ? '' : ` ${t.stats.cell.km(fmt.int(v))}`);

  return (
    <>
      {/* 월을 누르면 범례 자리에 그 달의 값이 나온다 — 손가락에 가리지 않는다 */}
      <div className="flex gap-3 pb-1 text-xs tabular-nums text-slate-600 dark:text-slate-300">
        {selected !== null && (
          <span className="font-bold text-slate-900 dark:text-slate-100">{fmtMonthName(selected)}</span>
        )}
        {prev && (
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-slate-400 dark:bg-slate-500" />
            {t.date.year(year - 1)}{valueText(prev[selected ?? 0])}
          </span>
        )}
        <span className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm bg-blue-600 dark:bg-blue-500" />
          {t.date.year(year)}{valueText(cur[selected ?? 0])}
        </span>
      </div>
      <div className="relative">
        <SelectionMarker className="bg-slate-900/5 dark:bg-white/10" />
        <svg viewBox={`0 0 ${WIDTH} 160`} className="relative block w-full" aria-label={t.year.monthly}>
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={flip(LEFT)}
                x2={flip(WIDTH)}
                y1={y(tick)}
                y2={y(tick)}
                className="stroke-slate-900/10 dark:stroke-white/10"
              />
              <text
                x={flip(LEFT - 5)}
                y={y(tick) + 3}
                textAnchor="end"
                className="fill-slate-600 text-[10px] dark:fill-slate-300"
              >
                {fmt.int(tick)}
              </text>
            </g>
          ))}
          {cur.map((v, i) => {
            const x = LEFT + i * slot;
            const center = x + slot / 2;
            return (
              <g key={i} onClick={() => setSelected(selected === i ? null : i)}>
                <rect
                  x={flip(x, slot)}
                  y={0}
                  width={slot}
                  height={160}
                  data-selected={selected === i || undefined}
                  className="fill-transparent"
                />
                {prev && bar(center - BAR_W - 1, prev[i], 'fill-slate-400 dark:fill-slate-500')}
                {bar(prev ? center + 1 : center - BAR_W / 2, v, 'fill-blue-600 dark:fill-blue-500')}
                <text
                  x={flip(center)}
                  y={BASE + 14}
                  textAnchor="middle"
                  className="fill-slate-600 text-[10px] dark:fill-slate-300"
                >
                  {i + 1}
                </text>
              </g>
            );
          })}
          {cur[maxIdx] > 0 && (
            <text
              x={flip(Math.min(WIDTH, LEFT + maxIdx * slot + slot / 2 + 16))}
              y={y(cur[maxIdx]) - 5}
              textAnchor="end"
              className="pointer-events-none fill-slate-900 text-[10px] font-bold dark:fill-slate-100"
            >
              {fmt.int(cur[maxIdx])}
            </text>
          )}
        </svg>
      </div>
      <details className="pt-2 text-xs text-slate-600 dark:text-slate-300">
        <summary>{t.year.showTable}</summary>
        <table className="mt-2 w-full text-end tabular-nums text-slate-900 dark:text-slate-100">
          <thead className="text-slate-600 dark:text-slate-300">
            <tr>
              <th className="text-start font-normal">{t.year.monthHead}</th>
              {prev && <th className="font-normal">{t.date.year(year - 1)}</th>}
              <th className="font-normal">{t.date.year(year)}</th>
            </tr>
          </thead>
          <tbody>
            {cur.map((v, i) => (
              <tr key={i} className="border-t border-slate-900/10 dark:border-white/10">
                <th className="py-1.5 text-start font-normal">{fmtMonthName(i)}</th>
                {prev && <td>{fmt.int(prev[i])}</td>}
                <td>{fmt.int(v)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
