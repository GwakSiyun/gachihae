// 3D 장면 준비 단계 — 로딩 화면이 실제 단계에 맞춰 진행 막대를 움직이게 (가짜 퍼센트 없음)
// loading: 3D 코드를 불러오는 중 → mounted: 장면 코드가 붙음 → drawing: 그리기 시작(WebGL 준비) → ready: 첫 화면이 실제로 그려짐
export type SceneStage = "loading" | "mounted" | "drawing" | "ready";

const ORDER: readonly SceneStage[] = ["loading", "mounted", "drawing", "ready"];
const EVENT = "gachihae:scene-stage";
let current: SceneStage = "loading";

/** 단계별 진행 막대 위치 (0~1) — 단계가 실제로 넘어갈 때만 움직임 */
export const STAGE_PROGRESS: Record<SceneStage, number> = { loading: 0.2, mounted: 0.45, drawing: 0.75, ready: 1 };

/** 앞 단계로 되돌아가지 않게 (늦게 온 알림 무시) */
export function laterStage(a: SceneStage, b: SceneStage): SceneStage {
  return ORDER.indexOf(b) > ORDER.indexOf(a) ? b : a;
}

export function getSceneStage(): SceneStage {
  return current;
}

export function emitSceneStage(stage: SceneStage): void {
  const next = laterStage(current, stage);
  if (next === current) return;
  current = next;
  window.dispatchEvent(new CustomEvent<SceneStage>(EVENT, { detail: next }));
}

export function onSceneStage(handler: (stage: SceneStage) => void): () => void {
  const listener = (e: Event): void => {
    const detail: unknown = (e as CustomEvent<unknown>).detail;
    if (typeof detail === "string" && (ORDER as readonly string[]).includes(detail)) handler(detail as SceneStage);
  };
  window.addEventListener(EVENT, listener);
  return (): void => window.removeEventListener(EVENT, listener);
}
