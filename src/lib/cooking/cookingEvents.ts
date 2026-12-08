// 근접 버튼([만들기]) → 요리 창 열기 — 같은 페이지 안 브라우저 이벤트 (부적 창과 같은 방식)
const COOKING_OPEN_EVENT = "gachihae:cooking-open";

export function emitCookingOpen(): void {
  window.dispatchEvent(new CustomEvent(COOKING_OPEN_EVENT));
}

export function onCookingOpen(handler: () => void): () => void {
  window.addEventListener(COOKING_OPEN_EVENT, handler);
  return (): void => window.removeEventListener(COOKING_OPEN_EVENT, handler);
}
