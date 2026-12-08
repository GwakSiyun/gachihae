// 근접 버튼([부적 받기]) → 부적 창 열기 — 같은 페이지 안 브라우저 이벤트 (소원 작성 창과 같은 방식)
const CHARM_OPEN_EVENT = "gachihae:charm-open";

export function emitCharmOpen(): void {
  window.dispatchEvent(new CustomEvent(CHARM_OPEN_EVENT));
}

export function onCharmOpen(handler: () => void): () => void {
  window.addEventListener(CHARM_OPEN_EVENT, handler);
  return (): void => window.removeEventListener(CHARM_OPEN_EVENT, handler);
}
