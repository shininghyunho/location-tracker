// 카카오 카테고리 검색 응답 중 추천에 쓰는 필드만
export interface KakaoPlaceDoc {
  id: string;
  place_name: string;
  distance: string;
  category_name: string;
}

export interface PlaceSuggestion {
  name: string;
  distanceM: number;
  category: string;
}

export function mergeSuggestions(batches: KakaoPlaceDoc[][], limit = 5): PlaceSuggestion[] {
  const seen = new Set<string>();
  const all: PlaceSuggestion[] = [];
  for (const doc of batches.flat()) {
    if (seen.has(doc.id)) continue;
    seen.add(doc.id);
    all.push({
      name: doc.place_name,
      distanceM: Number(doc.distance),
      category: doc.category_name.split(' > ').at(-1) ?? '',
    });
  }
  return all.sort((a, b) => a.distanceM - b.distanceM).slice(0, limit);
}

// 카카오에는 국내 장소만 있다. 좌표로 대략 나누고, 애매한 바다는 국내로 본다(ADR-010)
// 언어나 시간대로는 나눌 수 없다 — 여행 중에도 언어는 그대로고, 일본은 한국과 시간대가 같다
export function isInKorea(lat: number, lng: number): boolean {
  if (lat < 33 || lat > 38.7 || lng < 124.5) return false;
  // 부산보다 남쪽에서는 동경 129도 동쪽이 대마도와 규슈다. 그 위로는 독도까지 국내다
  return lng < (lat < 35 ? 129 : 132);
}

// 콘솔 쿼터(일 500)와 동일 — 도달하면 429 전에 로컬에서 먼저 끊는다
export const DAILY_CALL_LIMIT = 500;

export interface QuotaState {
  date: string;
  used: number;
  // 429·401 응답을 받은 날은 재시도해도 소용없으니 하루 잠근다
  blocked: boolean;
}

export function normalizeQuota(state: QuotaState | null, today: string): QuotaState {
  if (state === null || state.date !== today) return { date: today, used: 0, blocked: false };
  return state;
}

export function canCall(state: QuotaState, calls: number, limit = DAILY_CALL_LIMIT): boolean {
  return !state.blocked && state.used + calls <= limit;
}
