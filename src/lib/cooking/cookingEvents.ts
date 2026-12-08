// 근접 버튼([만들기]) → 요리 창 열기 — 같은 페이지 안 브라우저 이벤트 (부적 창과 같은 방식)
const COOKING_OPEN_EVENT = "gachihae:cooking-open";

export function emitCookingOpen(): void {
  window.dispatchEvent(new CustomEvent(COOKING_OPEN_EVENT));
}

export function onCookingOpen(handler: () => void): () => void {
  window.addEventListener(COOKING_OPEN_EVENT, handler);
  return (): void => window.removeEventListener(COOKING_OPEN_EVENT, handler);
}

// 끝 화면 [먹기] → 마을의 내 캐릭터가 먹는 동작
const COOKING_EAT_EVENT = "gachihae:cooking-eat";

export type EatFoodId = "mandu" | "tteokguk";

export function emitCookingEat(food: EatFoodId): void {
  window.dispatchEvent(new CustomEvent<EatFoodId>(COOKING_EAT_EVENT, { detail: food }));
}

export function onCookingEat(handler: (food: EatFoodId) => void): () => void {
  const listener = (e: Event): void => handler(e instanceof CustomEvent && e.detail === "tteokguk" ? "tteokguk" : "mandu");
  window.addEventListener(COOKING_EAT_EVENT, listener);
  return (): void => window.removeEventListener(COOKING_EAT_EVENT, listener);
}
