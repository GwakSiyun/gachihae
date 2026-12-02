// 화면을 누른 곳에서 가장 가까운 등불 찾기 — 순수 함수 (테스트 대상)
// 폰에서 멀리 떠 있는 작은 등불도 누르기 쉽게, 화면 기준 반경 안이면 고른다.

export interface ScreenPoint {
  id: number;
  x: number;
  y: number;
  /** 카메라 앞에 있는지 (뒤에 있으면 못 고름) */
  visible: boolean;
}

/** 손가락으로 누를 수 있는 반경 (CSS 픽셀) */
export const TAP_RADIUS = 34;
/** 이만큼 넘게 움직였으면 누른 게 아니라 끈 것 */
export const DRAG_THRESHOLD = 8;

export function pickNearest(points: readonly ScreenPoint[], tapX: number, tapY: number, radius: number = TAP_RADIUS): number | null {
  let best: { id: number; d: number } | null = null;
  for (const p of points) {
    if (!p.visible) continue;
    const d = Math.hypot(p.x - tapX, p.y - tapY);
    if (d <= radius && (!best || d < best.d)) best = { id: p.id, d };
  }
  return best?.id ?? null;
}

export function isTap(downX: number, downY: number, upX: number, upY: number): boolean {
  return Math.hypot(upX - downX, upY - downY) <= DRAG_THRESHOLD;
}
