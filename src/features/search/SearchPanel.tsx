import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getStaysByLabel } from '../../db/labels';
import { getAllStays } from '../../db/stays';
import { fmtDateWithDay, fmtDuration, HOUR_MS, todayStr } from '../../lib/date';
import { matchesPlaceName } from '../../lib/searchMatch';
import { computePlaceSummary } from './placeSummary';
import { getSearchHistory, pushSearchHistory, removeSearchHistory } from './searchHistory';
import { countVisits } from './visitCounts';
import { t } from '../../i18n';

// 연간 하이라이트와 같은 표기 — 총량은 분까지 쓰면 길어 시간으로 반올림
function fmtTotal(ms: number): string {
  return ms < HOUR_MS ? fmtDuration(ms) : t.date.hours(Math.round(ms / HOUR_MS));
}

function fmtDaysAgo(days: number): string {
  if (days === 0) return t.common.today;
  if (days === 1) return t.date.yesterday;
  return t.date.daysAgo(days);
}

interface SearchPanelProps {
  onPickDate: (date: string) => void;
}

export function SearchPanel({ onPickDate }: SearchPanelProps) {
  const [query, setQuery] = useState('');
  const [history, setHistory] = useState(getSearchHistory);
  const { data: places = [] } = useQuery({
    queryKey: ['search', 'labels'],
    queryFn: async () => countVisits(await getAllStays()),
  });
  const q = query.trim();
  // 별도 선택 state 없이 입력값이 라벨과 정확히 일치하면 선택으로 본다 — 목록 탭이 입력을 채우는 방식
  const selectedPlace = places.find((p) => p.label === q);
  const selected = selectedPlace?.label ?? null;
  const matches = q === '' ? places : places.filter((p) => matchesPlaceName(p.label, q));

  // 선택되는 순간이 곧 검색 — 진입 경로(타이핑·목록 탭) 구분 없이 기록
  useEffect(() => {
    if (selected !== null) setHistory(pushSearchHistory(selected));
  }, [selected]);

  // 이름이 바뀌었거나 지워져 더는 없는 라벨은 기록에 있어도 감춘다
  const recent = history.filter((l) => places.some((p) => p.label === l));

  const { data: visits = [] } = useQuery({
    queryKey: ['search', 'visits', selected],
    queryFn: () => getStaysByLabel(selected!),
    enabled: selected !== null,
  });
  const summary = useMemo(() => computePlaceSummary(visits, todayStr()), [visits]);

  return (
    <div className="absolute inset-0 mx-auto flex max-w-[40rem] flex-col px-4 pt-10 short:pt-2 wide:pt-4">
      <h1 className="pb-3 text-xl font-bold leading-[44px] text-slate-900 dark:text-slate-100">{t.search.title}</h1>

      <div className="flex items-center gap-2 rounded-full px-4 py-3 glass">
        <svg
          viewBox="0 0 16 16"
          className="h-4 w-4 shrink-0 text-slate-600 dark:text-slate-400"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <circle cx="7" cy="7" r="4.5" />
          <line x1="10.5" y1="10.5" x2="14" y2="14" strokeLinecap="round" />
        </svg>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.search.placeholder}
          className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-600 dark:text-slate-100 dark:placeholder:text-slate-300"
        />
      </div>

      <div className="mt-3 flex flex-col gap-3 overflow-y-auto overscroll-contain pb-3">
        {selectedPlace === undefined ? (
          <>
            {q === '' && recent.length > 0 && (
              <section className="glass-card rounded-[22px] py-2">
                <h3 className="px-4 pb-1 pt-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t.search.recent}
                </h3>
                {recent.map((l) => (
                  <div key={l} className="flex items-center">
                    <button
                      type="button"
                      onClick={() => setQuery(l)}
                      className="min-w-0 flex-1 truncate px-4 py-2.5 text-start text-sm font-semibold text-slate-900 dark:text-slate-100"
                    >
                      <bdi>{l}</bdi>
                    </button>
                    <button
                      type="button"
                      onClick={() => setHistory(removeSearchHistory(l))}
                      aria-label={t.search.removeRecent(l)}
                      className="px-4 py-2.5 text-sm text-slate-600 dark:text-slate-400"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </section>
            )}
            <section className="glass-card rounded-[22px] py-2">
              {q === '' && (
                <h3 className="px-4 pb-1 pt-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t.search.mostVisited}
                </h3>
              )}
              {matches.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setQuery(p.label)}
                  className="flex w-full items-baseline justify-between gap-3 px-4 py-2.5 text-start"
                >
                  <span className="min-w-0 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <bdi>{p.label}</bdi>
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-slate-600 dark:text-slate-400">
                    {t.stats.visits(p.visits)}
                  </span>
                </button>
              ))}
              {matches.length === 0 && (
                <p className="p-4 text-center text-sm text-slate-600 dark:text-slate-400">
                  {t.search.noMatch}
                </p>
              )}
            </section>
          </>
        ) : (
          <>
            <section className="glass-card rounded-[22px] p-4">
              <div className="flex items-center gap-2">
                <span className="min-w-0 truncate text-base font-bold text-slate-900 dark:text-slate-100">
                  <bdi>{selected}</bdi>
                </span>
                <span className="shrink-0 whitespace-nowrap rounded-full bg-blue-600/10 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-400/20 dark:text-blue-200">
                  {t.search.labelMark}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {t.search.summary(selectedPlace.visits, fmtTotal(summary.totalMs))}
                {summary.lastVisitDaysAgo !== null &&
                  ` · ${t.search.lastVisit(fmtDaysAgo(summary.lastVisitDaysAgo))}`}
              </p>
            </section>

            <section className="glass-card rounded-[22px] p-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{t.search.recentVisits}</h3>
              <p className="pb-1 pt-0.5 text-xs text-slate-600 dark:text-slate-400">
                {t.search.recentVisitsDesc}
              </p>
              <ul>
                {visits.map((v) => (
                  <li key={v.id} className="border-t border-slate-900/10 first:border-t-0 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => onPickDate(v.start_ts.slice(0, 10))}
                      className="flex w-full items-baseline justify-between py-2 text-start"
                    >
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {fmtDateWithDay(v.start_ts.slice(0, 10))}
                      </span>
                      <span className="shrink-0 whitespace-nowrap text-xs tabular-nums text-slate-600 dark:text-slate-300">
                        {v.start_ts.slice(11, 16)} – {v.end_ts.slice(11, 16)} ·{' '}
                        {fmtDuration(Date.parse(v.end_ts) - Date.parse(v.start_ts))}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
