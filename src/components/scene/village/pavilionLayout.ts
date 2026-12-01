// 보신각 치수·배치 — 순수 데이터·함수 (테스트 대상). 원점 = 건물 중심 바닥, 앞(계단)이 +z.
import { roofHeight, type RoofShape } from "./roofGeometry";

export const BASE_TOP = 1.9; // 마루 높이
export const ROOF_Y = 5.15; // 처마 높이
// cornerLift 0.95 → 0.5: 추녀가 너무 휘어 올라 보여 한국 처마처럼 완만하게
export const ROOF: RoofShape = { width: 9.6, depth: 7, height: 2.1, ridge: 0.42, cornerLift: 0.5, curve: 1.7 };

export const PILLAR_RADIUS = 0.27;
/** 네 모서리 기둥 (x, z) */
export const PILLAR_SPOTS: readonly (readonly [number, number])[] = [
  [-2.9, -2.1],
  [2.9, -2.1],
  [-2.9, 2.1],
  [2.9, 2.1],
];

export const LAMP_RADIUS = 0.2;
const LAMP_HALF_HEIGHT = 0.25; // 몸통 + 뚜껑 절반쯤
/** 처마 등은 기둥에서 바깥 대각선으로 이만큼 떨어진 처마 밑에 매단다 */
const LAMP_OFFSET: readonly [number, number] = [1.2, 1.0];
const LAMP_CENTER_Y = ROOF_Y - 0.4;

export interface EaveLamp {
  /** 등 몸통 가운데 */
  position: [number, number, number];
  /** 등 위에서 처마 밑까지 줄 길이 */
  cordLength: number;
}

/** 처마 밑면 높이 (지붕 곡면 그대로) */
export function eaveUndersideY(x: number, z: number): number {
  return ROOF_Y + roofHeight(x / (ROOF.width / 2), z / (ROOF.depth / 2), ROOF);
}

/**
 * 네 귀퉁이 처마 등 — 기둥 바깥쪽 처마 끝 쪽에 매달고, 줄은 처마 밑면까지 이어 붙인다.
 * (예전엔 줄 없이 공중에 떠 있었고, 기둥 바로 옆이라 기둥과 겹쳐 보였다)
 */
export function eaveLamps(): EaveLamp[] {
  return PILLAR_SPOTS.map(([px, pz]) => {
    const x = px + Math.sign(px) * LAMP_OFFSET[0];
    const z = pz + Math.sign(pz) * LAMP_OFFSET[1];
    const top = LAMP_CENTER_Y + LAMP_HALF_HEIGHT;
    return { position: [x, LAMP_CENTER_Y, z], cordLength: eaveUndersideY(x, z) - top };
  });
}

export const LAMP_TOP_OFFSET = LAMP_HALF_HEIGHT;
