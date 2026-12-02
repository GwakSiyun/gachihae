// "내 화면에서만 숨기기" — 숨긴 소원 번호를 이 브라우저(localStorage)에만 기억 (서버·다른 사람에겐 영향 없음)
// 토큰·개인정보가 아니라 소원 번호 목록이라 localStorage 에 둬도 된다.
// 저장값이 깨져 있어도(직접 고침 등) 앱이 멈추지 않게 읽을 때 검사한다.

export const HIDDEN_KEY = "gachihae:hidden-wishes";
/** 너무 많이 쌓이지 않게 최근 것만 */
export const HIDDEN_LIMIT = 500;

/** 저장된 문자열 → 숨긴 번호 목록 (깨진 값·숫자 아닌 값은 버림) */
export function parseHidden(raw: string | null): number[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter((v): v is number => typeof v === "number" && Number.isSafeInteger(v) && v > 0);
  } catch {
    return [];
  }
}

/** 하나 더 숨기기 — 중복 없이, 최근 것이 뒤로, 개수 제한 */
export function addHidden(list: readonly number[], id: number): number[] {
  const next = [...list.filter((v) => v !== id), id];
  return next.slice(-HIDDEN_LIMIT);
}

export function readHidden(): number[] {
  try {
    return parseHidden(window.localStorage.getItem(HIDDEN_KEY));
  } catch {
    return []; // 사생활 보호 모드 등으로 저장소를 못 쓰면 숨김 없이
  }
}

export function writeHidden(list: readonly number[]): void {
  try {
    window.localStorage.setItem(HIDDEN_KEY, JSON.stringify(list));
  } catch {
    // 저장 못 해도 이번 화면에선 숨김이 유지됨 (새로고침하면 다시 보임)
  }
}
