// 떡국 그릇 위 떡·고명 자리 — 순수 함수 (테스트 대상). 그릇 가운데 (0,0) SVG 좌표, 국물 반지름 BROTH_RADIUS 안에 들어간다.
// 난수 대신 고정 수식이라 새로고침해도 같은 모양.

export const BROTH_RADIUS = 100;
export interface Spot {
  x: number;
  y: number;
  /** 도 */
  rot: number;
}

/** 결정되는 0~1 값 (같은 i·salt 는 늘 같은 값) */
function hash01(i: number, salt: number): number {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function ringSpots(count: number, radius: number, offset: number, salt: number): Spot[] {
  return Array.from({ length: count }, (_, i) => {
    const a = offset + (i / count) * Math.PI * 2;
    const r = radius * (0.9 + hash01(i, salt) * 0.2);
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, rot: hash01(i, salt + 1) * 180 };
  });
}

/** 썰린 떡 — 바깥 둘레 9개 + 안쪽 5개 */
export const SLICE_SPOTS: readonly Spot[] = [...ringSpots(9, 58, 0.2, 1), ...ringSpots(5, 26, 0.9, 7)];

export type ToppingKind = "yellow" | "white" | "scallion" | "nori" | "beef";
export interface Topping extends Spot {
  kind: ToppingKind;
}

/** 고명 — 지단(노랑·흰색 채) · 파 · 김 · 고기 */
export const TOPPING_SPOTS: readonly Topping[] = [
  ...ringSpots(4, 14, 0.4, 11).map((s): Topping => ({ ...s, kind: "yellow" })),
  ...ringSpots(3, 20, 2.2, 13).map((s): Topping => ({ ...s, kind: "white" })),
  ...ringSpots(6, 56, 0.5, 17).map((s): Topping => ({ ...s, kind: "scallion" })),
  ...ringSpots(5, 36, 1.4, 19).map((s): Topping => ({ ...s, kind: "beef" })),
  ...ringSpots(5, 8, 0.1, 23).map((s): Topping => ({ ...s, kind: "nori" })),
];
