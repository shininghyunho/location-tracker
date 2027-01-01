import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Stay } from '../../db/stays';
import {
  countStaysByLabel,
  getAllLabels,
  relabelByName,
  updateStayLabel,
} from '../../db/labels';
import { appLog } from '../../lib/appLog';
import { matchesPlaceName } from '../../lib/searchMatch';
import { TIMELINE } from '../../lib/queryKeys';
import { BottomSheet } from '../../components/BottomSheet';
import { canSuggestPlaces, fetchNearbyPlaces } from '../places/kakaoPlaces';
import type { SuggestResult } from '../places/kakaoPlaces';
import { countNearbyUnlabeled, getNearbyLabels, relabelNearbyUnlabeled } from './nearestLabel';
import { DEFAULT_STAY_PARAMS } from './stayParams';
import { t } from '../../i18n';
import { RichText } from '../../components/RichText';
import { Exclamation } from '../../components/icons';

export function LabelSheet({ stay, onClose }: { stay: Stay; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [value, setValue] = useState(stay.label ?? '');
  const [saving, setSaving] = useState(false);
  // 다른 곳에서 쓰는 이름으로 저장하려 할 때 합칠 대상 수 — null이면 확인 단계 아님
  const [mergeCount, setMergeCount] = useState<number | null>(null);
  // 창을 열 때 한 번만 확인한다 — 해외 장소이거나 못 쓰는 날(한도 초과·키 거부)에는 버튼을 숨긴다
  const [canSuggest] = useState(() => canSuggestPlaces(stay.lat, stay.lng));
  // 좌표가 외부(카카오)로 나가는 기능이라 자동 조회 없이 버튼을 눌렀을 때만 채운다
  const [suggest, setSuggest] = useState<SuggestResult | null>(null);
  const [suggestLoading, setSuggestLoading] = useState(false);

  const onSuggest = async () => {
    setSuggestLoading(true);
    try {
      setSuggest(await fetchNearbyPlaces(stay.lat, stay.lng));
    } catch (e) {
      appLog('error', 'suggest', String(e));
      setSuggest({ ok: false, reason: 'unknown' });
    } finally {
      setSuggestLoading(false);
    }
  };

  const { data: nearbyLabels = [] } = useQuery({
    queryKey: ['nearbyLabels', stay.id],
    queryFn: () => getNearbyLabels(stay.lat, stay.lng),
  });
  const { data: allLabels = [] } = useQuery({ queryKey: ['allLabels'], queryFn: getAllLabels });

  // 이름을 바꾸면 함께 바뀌는 기록 수
  const { data: sameNameCount = 0 } = useQuery({
    queryKey: ['labelCount', stay.label],
    queryFn: () => countStaysByLabel(stay.label!),
    enabled: stay.label !== null,
  });
  // 이름 없는 장소에 이름을 붙이면 반경 안의 이름 없는 기록에도 붙는다
  const { data: nearbyUnlabeledCount = 0 } = useQuery({
    queryKey: ['nearbyUnlabeledCount', stay.id],
    queryFn: () => countNearbyUnlabeled(stay.lat, stay.lng),
    enabled: stay.label === null,
  });

  const query = value.trim();
  const changedCount = stay.label === null ? nearbyUnlabeledCount : sameNameCount;
  // 이름이 있던 기록을 비우면 이 기록만 지워지고, 이름 없는 기록은 저장할 것이 없다
  const removing = stay.label !== null && !query;
  const notice = removing
    ? t.label.removeOne
    : query && changedCount > 1
      ? stay.label === null
        ? t.label.renameNearby(changedCount, DEFAULT_STAY_PARAMS.radiusM)
        : t.label.renameAll(changedCount)
      : null;
  // 입력 중이면 전체 라벨에서 매칭, 비었으면 근처 라벨 추천
  const suggestions = query
    ? allLabels.filter((l) => matchesPlaceName(l, query) && l !== query)
    : nearbyLabels;

  const doSave = async (label: string | null) => {
    setSaving(true);
    try {
      // 이름 바꾸기 = 같은 이름을 쓰던 모든 체류를 함께 바꾼다. 라벨 제거는 이 체류만.
      if (stay.label && stay.label !== label) {
        if (label) await relabelByName(stay.label, label);
        else await updateStayLabel(stay.id, null);
      } else {
        await updateStayLabel(stay.id, label);
        if (label) await relabelNearbyUnlabeled(stay.lat, stay.lng, label);
      }
      await queryClient.invalidateQueries({ queryKey: [TIMELINE] });
      onClose();
    } catch (e) {
      appLog('error', 'label', String(e));
      setSaving(false);
    }
  };

  const onSave = async () => {
    // 빈 입력 저장 = 라벨 제거
    const label = value.trim() || null;
    if (label && label !== stay.label) {
      setSaving(true);
      try {
        const dup = await countStaysByLabel(label);
        if (dup > 0) {
          setMergeCount(dup);
          return;
        }
      } catch (e) {
        // 합쳐지는지 모르는 채로 저장하지 않는다
        appLog('error', 'label', String(e));
        return;
      } finally {
        setSaving(false);
      }
    }
    await doSave(label);
  };

  return (
    <BottomSheet onClose={onClose} compact title={t.label.title}>
      {mergeCount !== null ? (
        <>
          <p className="pt-2 text-sm text-slate-600 dark:text-slate-300">
            <RichText
              parts={t.label.merge(query, mergeCount)}
              boldClass="font-semibold text-slate-900 dark:text-slate-100"
            />
          </p>
          <div className="flex gap-2 pt-4">
            <button
              type="button"
              onClick={() => setMergeCount(null)}
              className="flex-1 glass-button glass-press rounded-full py-3 text-sm font-semibold text-slate-700 dark:text-slate-200"
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              onClick={() => doSave(query)}
              disabled={saving}
              className="flex-1 rounded-full bg-blue-600 py-3 text-sm font-semibold text-white disabled:bg-blue-300 dark:disabled:bg-blue-900"
            >
              {saving ? t.label.merging : t.label.mergeButton}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="pb-3 text-xs text-slate-600 dark:text-slate-400">
            {stay.lat.toFixed(5)}, {stay.lng.toFixed(5)}
          </div>
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={t.label.placeholder}
            className="glass-button w-full rounded-[18px] px-4 py-3 text-sm text-slate-900 placeholder:text-slate-600 dark:text-slate-100 dark:placeholder:text-slate-400"
          />
          {notice && (
            <div className="flex gap-1.5 px-1 pt-2 text-xs text-slate-600 dark:text-slate-400">
              <Exclamation />
              <div>
                <p>{notice}</p>
                {stay.label && query && query !== stay.label && (
                  <p>
                    <bdi>'{stay.label}'</bdi>{' '}
                    <span className="inline-block rtl:-scale-x-100">→</span> <bdi>'{query}'</bdi>
                  </p>
                )}
              </div>
            </div>
          )}
          {suggestions.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-3">
              {suggestions.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setValue(l)}
                  className="glass-button glass-press rounded-full px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  {l}
                </button>
              ))}
            </div>
          )}
          {canSuggest && suggest === null && (
            <button
              type="button"
              onClick={onSuggest}
              disabled={suggestLoading}
              className="mt-3 w-full glass-button glass-press rounded-full py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40"
            >
              {suggestLoading ? t.label.suggesting : t.label.suggest}
            </button>
          )}
          {suggest !== null &&
            (suggest.ok ? (
              suggest.places.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-3">
                  {suggest.places.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => setValue(p.name)}
                      className="glass-button glass-press rounded-full px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300"
                    >
                      {p.name} · {p.distanceM}m
                    </button>
                  ))}
                </div>
              ) : (
                <p className="pt-3 text-xs text-slate-600 dark:text-slate-400">
                  {t.label.noSuggestions}
                </p>
              )
            ) : (
              <p className="pt-3 text-xs text-slate-600 dark:text-slate-400">
                {t.label.suggestError[suggest.reason]}
              </p>
            ))}
          <div className="flex gap-2 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 glass-button glass-press rounded-full py-3 text-sm font-semibold text-slate-700 dark:text-slate-200"
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              onClick={onSave}
              disabled={saving || (stay.label === null && !query)}
              className="flex-1 rounded-full bg-blue-600 py-3 text-sm font-semibold text-white disabled:bg-blue-300 dark:disabled:bg-blue-900"
            >
              {saving ? t.label.saving : removing ? t.label.removeButton : t.label.save}
            </button>
          </div>
        </>
      )}
    </BottomSheet>
  );
}
