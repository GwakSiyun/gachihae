// 캐릭터가 걸을 수 있는 곳 — 순수 함수 (테스트 대상). v2 걷기용.
// 1) 높이 지도: 어디에 서면 발 높이가 몇 m인지 (바닥 0 · 소원등 광장 1.2 · 보신각 축대 2.4 · 계단은 경사 · 아치 다리는 볼록)
// 2) 한 걸음 규칙: 한 번에 MAX_STEP 보다 크게 오르내리지 못함 → 축대 벽은 계단으로만 오르고, 위에서 뛰어내리지도 못함
// 3) 막힘: 강물(다리 위 제외) · 마을 밖 눈 언덕 · 나무 · 석등 · 팻말(소원등 광장·보신각·강가) · 소원등 광장 울타리 · 보신각 기단
// 4) 부딪히면 벽을 따라 미끄러짐 (딱 멈추지 않게)
// 배치 값은 마을 모델(places · riverLayout · decorLayout · BellPavilion · SkyDeck)과 같은 값을 쓴다.
import { PLAZA } from "./ground";
import { placeTrees, pathLanternSpots } from "./decorLayout";
import {
  BELL_PLACE,
  BELL_TERRACE,
  DECK_SIGN,
  SKY_DECK,
  STEP,
  deckEntranceAngle,
  deckEntranceLanterns,
  deckStairsLength,
  stepsFor,
  type Vec2,
} from "./places";
import { RIVER_SIGN } from "./riverLanternLayout";
import { RIVER_BANK, RIVER_WIDTH, bridge, bridgeArchY, deckStoneBridge, distanceToRiver } from "./riverLayout";

export const WALK = {
  /** 캐릭터 몸 반지름 (m) — 장애물을 이만큼 더 넓게 본다 */
  characterRadius: 0.3,
  /** 한 걸음에 오르내릴 수 있는 높이 (계단 한 칸 0.3 · 낮은 돌다리 0.35 는 됨, 축대 벽은 안 됨) */
  maxStep: 0.4,
  /** 한 번에 검사하는 최대 이동 거리 — 빠른 프레임에 벽을 건너뛰지 않게 잘게 나눔 */
  subStep: 0.1,
};

/** 처음 서는 곳 — 돌 광장 가운데 */
export const SPAWN: Vec2 = [PLAZA.center[0], PLAZA.center[1]];

/** 마을 경계 — 바닥이 평평한 범위(ground.FLAT_RADIUS 22)보다 조금 안쪽. 바깥은 눈 언덕 */
const BOUNDARY = { centerZ: -8, xScale: 0.8, radius: 20.5 };

// ── 모델과 맞춘 치수 ───────────────────────────────────────────
const ARCH_PEAK = 0.9; // ArchBridge PEAK
const ARCH_DECK = 0.2; // 다리 판 두께·바닥에서 띄운 높이 (ArchBridge: 0.08 + 판 0.12)
const ARCH_WALK_HALF = 1.0; // 아치 다리 폭 2.4 중 난간 안쪽 반폭
const STONE_BRIDGE_TOP = 0.35; // SkyDeck 돌다리 윗면
const STONE_BRIDGE_WALK_HALF = 0.8; // 양옆 돌턱(±0.95) 안쪽
const DECK_FENCE_INNER = SKY_DECK.radius - 0.4; // 울타리(반지름 -0.2) 안쪽까지 걸음
const DECK_WALL_OUTER = SKY_DECK.radius + 0.25; // 둥근 단 아래쪽이 조금 더 넓음
const PAVILION = { halfWidth: 5.2, halfDepth: 4.3, stepsHalfWidth: 1.6, stepsFrontZ: 5.9 }; // BellPavilion 아래 기단·앞 계단
const BELL_FRONT_LANTERNS: readonly Vec2[] = [
  [-2.4, 6.3],
  [2.4, 6.3],
]; // BellPavilion 석등 (보신각 중심 기준)
const BELL_SIGN: Vec2 = [-3.7, BELL_PLACE.frontRow]; // BosingakPlace 팻말 (보신각 중심 기준)

interface Circle {
  x: number;
  z: number;
  r: number;
}

const TREE_TRUNK = 0.65; // 나무 크기 1 일 때 부딪히는 반지름 (아래쪽 가지 포함)
const LANTERN_R = 0.4;
const SIGN_R = 0.6;

/** 둥근 장애물 — 나무 · 석등 · 팻말 */
function circleObstacles(): Circle[] {
  const [bx, bz] = BELL_PLACE.center;
  return [
    ...placeTrees(7).map((t) => ({ x: t.x, z: t.z, r: TREE_TRUNK * t.scale })),
    ...pathLanternSpots().map(([x, z]) => ({ x, z, r: LANTERN_R })),
    ...deckEntranceLanterns().map(([x, z]) => ({ x, z, r: LANTERN_R })),
    ...BELL_FRONT_LANTERNS.map(([x, z]) => ({ x: bx + x, z: bz + z, r: LANTERN_R })),
    { x: bx + BELL_SIGN[0], z: bz + BELL_SIGN[1], r: SIGN_R },
    { x: DECK_SIGN.position[0], z: DECK_SIGN.position[1], r: DECK_SIGN.halfWidth * 0.8 },
    { x: RIVER_SIGN.position[0], z: RIVER_SIGN.position[1], r: RIVER_SIGN.halfWidth * 0.8 },
  ];
}

const OBSTACLES: readonly Circle[] = circleObstacles();
const ARCH = bridge();
const STONE_BRIDGE = deckStoneBridge();
const TERRACE_STAIRS_LENGTH = stepsFor(BELL_TERRACE.height) * STEP.depth;

/** 소원등 광장 중심 기준 (입구 방향으로 얼마나 나왔는지 · 옆으로 얼마나 벗어났는지) */
function deckLocal(x: number, z: number): { along: number; across: number; r: number } {
  const a = deckEntranceAngle();
  const dx = x - SKY_DECK.center[0];
  const dz = z - SKY_DECK.center[1];
  return {
    along: dx * Math.cos(a) + dz * Math.sin(a),
    across: -dx * Math.sin(a) + dz * Math.cos(a),
    r: Math.hypot(dx, dz),
  };
}

function blockedByObstacle(x: number, z: number, radius: number): boolean {
  for (const o of OBSTACLES) if (Math.hypot(x - o.x, z - o.z) < o.r + radius) return true;
  // 보신각 아래 기단 + 앞 계단 (종 앞까지 올라가는 건 v5 에서)
  const [bx, bz] = BELL_PLACE.center;
  const lx = Math.abs(x - bx);
  const lz = z - bz;
  if (lx < PAVILION.halfWidth + radius && Math.abs(lz) < PAVILION.halfDepth + radius) return true;
  if (lx < PAVILION.stepsHalfWidth + radius && lz >= 0 && lz < PAVILION.stepsFrontZ + radius) return true;
  return false;
}

/** 아치 다리 위면 그 자리 발 높이, 아니면 null */
function archBridgeHeight(x: number, z: number): number | null {
  const half = ARCH.length / 2;
  const t = (z - ARCH.center[1]) / half;
  if (Math.abs(x - ARCH.center[0]) > ARCH_WALK_HALF || Math.abs(t) > 1) return null;
  return ARCH_DECK + bridgeArchY(t, ARCH_PEAK);
}

/** 소원등 광장 앞 돌다리 위면 발 높이, 아니면 null */
function stoneBridgeHeight(x: number, z: number): number | null {
  const s = Math.sin(STONE_BRIDGE.rotationY);
  const c = Math.cos(STONE_BRIDGE.rotationY);
  const dx = x - STONE_BRIDGE.center[0];
  const dz = z - STONE_BRIDGE.center[1];
  const along = dx * s + dz * c;
  const across = dx * c - dz * s;
  if (Math.abs(along) > STONE_BRIDGE.length / 2 || Math.abs(across) > STONE_BRIDGE_WALK_HALF) return null;
  return STONE_BRIDGE_TOP;
}

/**
 * 이 자리에 섰을 때 발 높이 (m). 설 수 없는 곳(강물·마을 밖·장애물·울타리)은 null.
 * radius: 몸 반지름만큼 장애물·경계를 넓게 본다.
 */
export function walkHeight(x: number, z: number, radius: number = WALK.characterRadius): number | null {
  if (Math.hypot(x * BOUNDARY.xScale, z - BOUNDARY.centerZ) > BOUNDARY.radius - radius) return null;
  if (blockedByObstacle(x, z, radius)) return null;

  // 다리는 물 위라 먼저
  const arch = archBridgeHeight(x, z);
  if (arch !== null) return arch;
  const stone = stoneBridgeHeight(x, z);
  if (stone !== null) return stone;
  if (distanceToRiver(x, z) < RIVER_WIDTH / 2 + RIVER_BANK * 0.5) return null;

  // 보신각 축대 계단 (축대 앞면에서 바깥으로 내려감) · 축대 위
  const [bx, bz] = BELL_PLACE.center;
  const lz = z - bz;
  const stairsDown = lz - BELL_TERRACE.front; // 0 = 계단 맨 위
  if (Math.abs(x - bx) < BELL_TERRACE.stairsWidth / 2 - 0.1 && stairsDown >= 0 && stairsDown <= TERRACE_STAIRS_LENGTH) {
    return BELL_TERRACE.height * (1 - stairsDown / TERRACE_STAIRS_LENGTH);
  }
  if (Math.abs(x - bx) <= BELL_TERRACE.halfWidth && lz >= -BELL_TERRACE.back && lz <= BELL_TERRACE.front) {
    return BELL_TERRACE.height;
  }

  // 소원등 광장 계단 · 위 (울타리 입구로만)
  const deck = deckLocal(x, z);
  const stairsLength = deckStairsLength();
  const stairsTop = SKY_DECK.radius - 0.1;
  const inCorridor = Math.abs(deck.across) < SKY_DECK.stairsWidth / 2 - 0.1 && deck.along > 0;
  if (inCorridor && deck.along >= stairsTop && deck.along <= stairsTop + stairsLength) {
    return SKY_DECK.height * (1 - (deck.along - stairsTop) / stairsLength);
  }
  if (deck.r <= DECK_WALL_OUTER) {
    if (deck.r > DECK_FENCE_INNER && !inCorridor) return null; // 울타리
    return SKY_DECK.height;
  }
  return 0;
}

export interface WalkPosition {
  x: number;
  z: number;
  /** 발 높이 */
  y: number;
}

function tryStep(from: WalkPosition, x: number, z: number): WalkPosition | null {
  const y = walkHeight(x, z);
  if (y === null || Math.abs(y - from.y) > WALK.maxStep) return null;
  return { x, z, y };
}

/**
 * (dx, dz) 만큼 걸으려 할 때 실제로 도착하는 곳. 막히면 x 만 · z 만 움직여 벽을 따라 미끄러진다.
 * 큰 이동은 잘게 나눠 검사 (벽을 뚫고 지나가지 않게).
 */
export function moveCharacter(from: WalkPosition, dx: number, dz: number): WalkPosition {
  const dist = Math.hypot(dx, dz);
  const n = Math.max(1, Math.ceil(dist / WALK.subStep));
  let pos = from;
  for (let i = 0; i < n; i += 1) {
    const sx = dx / n;
    const sz = dz / n;
    pos = tryStep(pos, pos.x + sx, pos.z + sz) ?? tryStep(pos, pos.x + sx, pos.z) ?? tryStep(pos, pos.x, pos.z + sz) ?? pos;
  }
  return pos;
}

/** 처음 위치 (발 높이 포함) */
export function spawnPosition(): WalkPosition {
  return { x: SPAWN[0], z: SPAWN[1], y: walkHeight(SPAWN[0], SPAWN[1]) ?? 0 };
}
