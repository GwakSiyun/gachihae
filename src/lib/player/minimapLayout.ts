// 미니맵 — 장소를 둥근 타일 + 아이콘으로 단순하게 (실제 축소 지도가 아니라 "장소 사이 연결"만).
// 타일 자리는 실제 방향대로: 위 보신각 · 왼쪽 강가 · 오른쪽 소원등 광장 · 아래 가운데 돌 광장 · 아래 양옆 나중 장소.
// 지금 있는 장소 = 캐릭터와 가장 가까운 장소 (순수 함수, 테스트 대상)
import { PLAZA } from "../../components/scene/village/ground";
import { BELL_PLACE, RESERVED_SPOTS, SKY_DECK, type Vec2 } from "../../components/scene/village/places";
import { RIVER_SIGN } from "../../components/scene/village/riverLanternLayout";

export type MapNodeId = "bell" | "river" | "deck" | "plaza" | "charm" | "food";

export interface MapNode {
  id: MapNodeId;
  label: string;
  icon: string;
  /** 미니맵 격자 칸 (열 0~2, 행 0~2) */
  col: number;
  row: number;
  /** 마을 안 실제 자리 (가장 가까운 장소 고르기용) */
  world: Vec2;
  /** 아직 열리지 않은 곳 (흐리게) */
  locked: boolean;
}

export const MAP_NODES: readonly MapNode[] = [
  { id: "bell", label: "보신각", icon: "🔔", col: 1, row: 0, world: [BELL_PLACE.center[0], BELL_PLACE.center[1] + 4], locked: false },
  { id: "river", label: "강가", icon: "🪷", col: 0, row: 1, world: RIVER_SIGN.position, locked: false },
  { id: "deck", label: "소원등", icon: "🏮", col: 2, row: 1, world: SKY_DECK.center, locked: false },
  { id: "plaza", label: "광장", icon: "❄️", col: 1, row: 2, world: [PLAZA.center[0], PLAZA.center[1]], locked: false },
  { id: "charm", label: "부적", icon: "🧧", col: 0, row: 2, world: RESERVED_SPOTS.charmShop, locked: false },
  { id: "food", label: "포장마차", icon: "🥟", col: 2, row: 2, world: RESERVED_SPOTS.foodStall, locked: false },
];

/** 타일 사이 연결 — 실제 돌길이 있는 곳만 (광장 → 각 장소 · 보신각 ↔ 소원등 광장) */
export const MAP_LINKS: readonly (readonly [MapNodeId, MapNodeId])[] = [
  ["plaza", "bell"],
  ["plaza", "river"],
  ["plaza", "deck"],
  ["plaza", "charm"],
  ["plaza", "food"],
  ["bell", "deck"],
];

/** 캐릭터와 가장 가까운 장소 */
export function nearestNode(x: number, z: number): MapNodeId {
  let best: { id: MapNodeId; d: number } = { id: "plaza", d: Infinity };
  for (const n of MAP_NODES) {
    const d = Math.hypot(x - n.world[0], z - n.world[1]);
    if (d < best.d) best = { id: n.id, d };
  }
  return best.id;
}

/** 캐릭터가 보는 방향(facing, 진행 방향 (sin, cos) = (x, z)) → 화살표 회전(도, 화면 시계 방향). 화살표는 기본으로 위(북쪽)를 가리킴 */
export function arrowRotation(facing: number): number {
  return 180 - (facing * 180) / Math.PI;
}
