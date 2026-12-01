// 석등 부품 목록 — 한 곳에서 정의해서 "하나짜리 석등(StoneLantern)"과 "여러 개 한 번에 그리는 석등(PathLanterns)"이
// 늘 똑같은 모양이 되게 한다 (예전엔 광장 석등을 따로 단순하게 만들어 모양이 달랐다).
// 받침돌·눈 · 팔각 기둥 · 받침 · 불 칸(불빛 상자 + 네 모서리 돌기둥) · 지붕돌(판 + 45° 돌린 4각뿔) · 눈 · 꼭대기 구슬
import { PALETTE } from "./palette";

export const LAMP_COLOR = "#ffcf7a";
/** 불빛 번짐 높이 (불 칸 가운데) */
export const LANTERN_GLOW_Y = 1.2;

export type PartShape = "cylinder" | "box" | "cone" | "ico";

export interface LanternPart {
  key: string;
  shape: PartShape;
  /** three.js 도형 인자 그대로 */
  args: readonly number[];
  position: readonly [number, number, number];
  rotationY?: number;
  color: string;
  /** 조명 영향 없이 밝게 (불빛) */
  glow?: boolean;
  flat?: boolean;
}

const QUARTER = Math.PI / 4;

export const STONE_LANTERN_PARTS: readonly LanternPart[] = [
  { key: "base", shape: "cylinder", args: [0.34, 0.38, 0.2, 8], position: [0, 0.1, 0], color: PALETTE.stoneDark, flat: true },
  { key: "baseSnow", shape: "cylinder", args: [0.3, 0.33, 0.03, 8], position: [0, 0.215, 0], color: PALETTE.snow },
  { key: "pillar", shape: "cylinder", args: [0.1, 0.12, 0.72, 8], position: [0, 0.58, 0], color: PALETTE.stone, flat: true },
  { key: "support", shape: "box", args: [0.5, 0.09, 0.5], position: [0, 0.98, 0], color: PALETTE.stone },
  { key: "lamp", shape: "box", args: [0.28, 0.32, 0.28], position: [0, 1.2, 0], color: LAMP_COLOR, glow: true },
  { key: "post1", shape: "box", args: [0.09, 0.36, 0.09], position: [-0.17, 1.2, -0.17], color: PALETTE.stone },
  { key: "post2", shape: "box", args: [0.09, 0.36, 0.09], position: [0.17, 1.2, -0.17], color: PALETTE.stone },
  { key: "post3", shape: "box", args: [0.09, 0.36, 0.09], position: [-0.17, 1.2, 0.17], color: PALETTE.stone },
  { key: "post4", shape: "box", args: [0.09, 0.36, 0.09], position: [0.17, 1.2, 0.17], color: PALETTE.stone },
  { key: "slab", shape: "box", args: [0.66, 0.06, 0.66], position: [0, 1.42, 0], color: PALETTE.stoneDark },
  { key: "roof", shape: "cone", args: [0.47, 0.22, 4], position: [0, 1.55, 0], rotationY: QUARTER, color: PALETTE.stoneDark, flat: true },
  { key: "roofSnow", shape: "cone", args: [0.38, 0.18, 4], position: [0, 1.6, 0], rotationY: QUARTER, color: PALETTE.snow, flat: true },
  { key: "finial", shape: "ico", args: [0.07, 0], position: [0, 1.74, 0], color: PALETTE.stone, flat: true },
];
