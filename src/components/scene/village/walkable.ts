// 캐릭터가 걸을 수 있는 곳 — 순수 함수 (테스트 대상). v2 걷기용.
// 1) 높이 지도: 어디에 서면 발 높이가 몇 m인지 (바닥 0 · 소원등 광장 1.2 · 보신각 축대 2.4 · 계단은 경사 · 아치 다리는 볼록)
// 2) 한 걸음 규칙: 한 번에 MAX_STEP 보다 크게 오르내리지 못함 → 축대 벽은 계단으로만 오르고, 위에서 뛰어내리지도 못함
// 3) 막힘: 강물(다리 위 제외) · 마을 밖 눈 언덕 · 나무 · 석등 · 팻말(소원등 광장·보신각·강가) · 소원등 광장 울타리 · 종각 난간·기둥·종·당목
//    (종각은 앞 계단 5칸으로 마루까지 올라갈 수 있음 — 마루 위에서 [종 치기])
// 4) 부딪히면 벽을 따라 미끄러짐 (딱 멈추지 않게)
// 배치 값은 마을 모델(places · riverLayout · decorLayout · BellPavilion · SkyDeck)과 같은 값을 쓴다.
import { PLAZA } from "./ground";
import { placeTrees, pathLanternSpots } from "./decorLayout";
import { BASE_TOP, PILLAR_RADIUS, PILLAR_SPOTS } from "./pavilionLayout";
import {
  BELL_DECK_PATH_HALF,
  BELL_PLACE,
  BELL_TERRACE,
  CHARM_SHOP,
  CHARM_SIGN,
  FOOD_SIGN,
  FOOD_STALL,
  DECK_SIGN,
  bellDeckPath,
  charmShopFrontX,
  charmShopPath,
  foodStallFrontX,
  foodStallPath,
  SKY_DECK,
  STEP,
  deckEntranceAngle,
  deckEntranceLanterns,
  deckStairsLength,
  stepsFor,
  type Vec2,
} from "./places";
import { RIVER_SIGN } from "./riverLanternLayout";
import {
  RIVER_BANK,
  RIVER_WIDTH,
  bellPathAroundBridge,
  bridge,
  bridgeArchY,
  deckPathAroundStream,
  deckStoneBridge,
  distanceToRiver,
  segmentEnds,
} from "./riverLayout";

export const WALK = {
  /** 캐릭터 몸 반지름 (m) — 장애물을 이만큼 더 넓게 본다 */
  characterRadius: 0.4, // 캐릭터를 1.35배 키운 뒤 (몸통·치마 반폭 약 0.4)
  /** 한 걸음에 오르내릴 수 있는 높이 (계단 한 칸 0.3 · 낮은 돌다리 0.35 는 됨, 축대 벽은 안 됨) */
  maxStep: 0.4,
  /** 한 번에 검사하는 최대 이동 거리 — 빠른 프레임에 벽을 건너뛰지 않게 잘게 나눔 */
  subStep: 0.1,
};

/** 계단 양옆 돌 난간 폭 (Terrace Stairs: 0.24, 계단 가장자리에서 0.12 바깥이 가운데) */
const STAIR_RAIL = 0.24;

/**
 * 계단 디딤돌 높이 — down: 맨 윗단(축대 가장자리)에서 바깥으로 내려온 거리, 칸 깊이 STEP.depth.
 * 매끈한 경사로로 계산하면 디딤돌 위에서 발이 묻혀서, 실제 디딤돌 높이(칸마다 STEP.height)를 쓴다.
 */
export function stairStepHeight(height: number, down: number): number {
  const steps = stepsFor(height);
  const fromTop = Math.min(steps - 1, Math.max(0, Math.floor(down / STEP.depth)));
  const k = steps - 1 - fromTop; // 0 = 맨 아랫단
  return Math.min(height, (k + 1) * STEP.height);
}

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
/**
 * 종각(BellPavilion) 치수 — 보신각 중심 기준, 축대 윗면(2.4)에서 잰 높이.
 * 아래 기단(10.4×8.6, 높이 1.0) 위에 마루(8.4×6.8, 높이 1.9) — 앞 계단 5칸(칸 0.38, 깊이 0.5, 폭 3.2, z 3.4~5.9)으로 마루까지.
 * 마루 둘레 난간(가로 ±4.0 · 세로 ±3.25, 앞은 계단 자리 |x|<1.7 만 열림). 마루 위: 기둥 4개 · 종 · 당목은 부딪힘
 */
const PAVILION = {
  lowerHalfWidth: 5.2,
  lowerHalfDepth: 4.3,
  lowerTop: 1.0,
  upperHalfWidth: 4.2,
  upperHalfDepth: 3.4,
  floor: BASE_TOP,
  stepsHalfWidth: 1.6,
  stepsBackZ: 3.4,
  stepsFrontZ: 5.9,
  stepCount: 5,
  stepDepth: 0.5,
  railHalfWidth: 4.0,
  railHalfDepth: 3.25,
  railOpenHalfWidth: 1.7,
  /** 종 몸통 반지름 (부딪힘) · 당목(종 왼쪽 통나무) */
  bellRadius: 0.95,
  log: { x0: -2.8, x1: -1.0, halfDepth: 0.2 },
};
const BELL_FRONT_LANTERNS: readonly Vec2[] = [
  [-2.4, 6.3],
  [2.4, 6.3],
]; // BellPavilion 석등 (보신각 중심 기준)
const BELL_SIGN: Vec2 = [-3.7, BELL_PLACE.frontRow]; // BosingakPlace 팻말 (보신각 중심 기준)

/** 돌 광장 윗면 · 돌길 윗면 높이 (VillageGround · BellPath · SkyDeck 돌길) */
const PLAZA_TOP = 0.125;
const PATH_TOP = 0.07; // 돌길 판: 가운데 0.04 + 두께 0.06 / 2

function distanceToSegment(px: number, pz: number, a: Vec2, b: Vec2): number {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / len2));
  return Math.hypot(px - (a[0] + t * dx), pz - (a[1] + t * dz));
}

/** 돌길(보신각 길 1.1 · 소원등 광장 길 0.75 반폭) 위인지 */
const STONE_PATHS: readonly { a: Vec2; b: Vec2; half: number }[] = [
  ...bellPathAroundBridge().map((seg) => ({ ends: segmentEnds(seg), half: 1.1 })),
  ...deckPathAroundStream().map((seg) => ({ ends: segmentEnds(seg), half: 0.75 })),
  { ends: segmentEnds(bellDeckPath()), half: BELL_DECK_PATH_HALF },
  { ends: segmentEnds(charmShopPath()), half: 0.75 },
  { ends: segmentEnds(foodStallPath()), half: 0.75 },
].map(({ ends, half }) => ({ a: ends[0], b: ends[1], half }));

function onStonePath(x: number, z: number): boolean {
  return STONE_PATHS.some((p) => distanceToSegment(x, z, p.a, p.b) <= p.half);
}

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
    { x: CHARM_SIGN.position[0], z: CHARM_SIGN.position[1], r: CHARM_SIGN.halfWidth * 0.8 },
    { x: FOOD_SIGN.position[0], z: FOOD_SIGN.position[1], r: FOOD_SIGN.halfWidth * 0.8 },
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
  // 포장마차 몸통 + 카운터 (앞면 x 까지) — 사각형
  const [fx, fz] = FOOD_STALL.center;
  if (
    x > foodStallFrontX() - radius &&
    x < fx + FOOD_STALL.halfDepth + radius &&
    Math.abs(z - fz) < FOOD_STALL.halfWidth + radius
  )
    return true;
  // 부적 상점 몸통 + 카운터 (앞면 x 까지) — 사각형
  const [sx, sz] = CHARM_SHOP.center;
  if (
    x > sx - CHARM_SHOP.halfDepth - radius &&
    x < charmShopFrontX() + radius &&
    Math.abs(z - sz) < CHARM_SHOP.halfWidth + radius
  )
    return true;
  // 종각 마루 위 기둥 · 종 · 당목
  const [bx, bz] = BELL_PLACE.center;
  const px = x - bx;
  const pz = z - bz;
  for (const [cx, cz] of PILLAR_SPOTS) if (Math.hypot(px - cx, pz - cz) < PILLAR_RADIUS + radius) return true;
  if (Math.hypot(px, pz) < PAVILION.bellRadius + radius) return true;
  if (px > PAVILION.log.x0 - radius && px < PAVILION.log.x1 + radius && Math.abs(pz) < PAVILION.log.halfDepth + radius) return true;
  return false;
}

const ARCH_RAIL_OUTER = 1.27; // 아치 다리 난간 바깥 (폭 2.4 / 2 + 기둥 0.07)
const STONE_CURB_OUTER = 1.04; // 돌다리 양옆 돌턱 바깥 (±0.95 + 반폭 0.09)

/** 돌다리 기준 (다리 방향으로 얼마나 · 옆으로 얼마나) */
function stoneBridgeLocal(x: number, z: number): { along: number; across: number } {
  const s = Math.sin(STONE_BRIDGE.rotationY);
  const c = Math.cos(STONE_BRIDGE.rotationY);
  const dx = x - STONE_BRIDGE.center[0];
  const dz = z - STONE_BRIDGE.center[1];
  return { along: dx * s + dz * c, across: dx * c - dz * s };
}

/**
 * 다리 양옆 난간·돌턱 — 다리 길이 전체에 걸쳐 막힘.
 * 없으면 다리 끝 옆 좁은 땅으로 들어가 다리(돌턱)로도 물로도 못 가서 끼었다.
 */
function blockedByBridgeSides(x: number, z: number, radius: number): boolean {
  const archT = (z - ARCH.center[1]) / (ARCH.length / 2);
  const archSide = Math.abs(x - ARCH.center[0]);
  if (Math.abs(archT) <= 1 && archSide > ARCH_WALK_HALF - radius && archSide < ARCH_RAIL_OUTER + radius) return true;
  const { along, across } = stoneBridgeLocal(x, z);
  const stoneSide = Math.abs(across);
  return (
    Math.abs(along) <= STONE_BRIDGE.length / 2 + radius &&
    stoneSide > STONE_BRIDGE_WALK_HALF - radius &&
    stoneSide < STONE_CURB_OUTER + radius
  );
}

/** 아치 다리 위면 그 자리 발 높이, 아니면 null — 몸(radius)이 난간 안쪽에 다 들어가는 폭만 */
function archBridgeHeight(x: number, z: number, radius: number): number | null {
  const half = ARCH.length / 2;
  const t = (z - ARCH.center[1]) / half;
  if (Math.abs(x - ARCH.center[0]) > ARCH_WALK_HALF - radius || Math.abs(t) > 1) return null;
  return ARCH_DECK + bridgeArchY(t, ARCH_PEAK);
}

/** 소원등 광장 앞 돌다리 위면 발 높이, 아니면 null — 몸(radius)이 양옆 돌턱 안쪽에 다 들어가는 폭만 */
function stoneBridgeHeight(x: number, z: number, radius: number): number | null {
  const { along, across } = stoneBridgeLocal(x, z);
  if (Math.abs(along) > STONE_BRIDGE.length / 2 || Math.abs(across) > STONE_BRIDGE_WALK_HALF - radius) return null;
  return STONE_BRIDGE_TOP;
}

/**
 * 이 자리에 섰을 때 발 높이 (m). 설 수 없는 곳(강물·마을 밖·장애물·울타리)은 null.
 * radius: 몸 반지름만큼 장애물·경계를 넓게 본다.
 */
export function walkHeight(x: number, z: number, radius: number = WALK.characterRadius): number | null {
  if (Math.hypot(x * BOUNDARY.xScale, z - BOUNDARY.centerZ) > BOUNDARY.radius - radius) return null;
  if (blockedByObstacle(x, z, radius)) return null;
  if (blockedByBridgeSides(x, z, radius)) return null;

  // 다리는 물 위라 먼저
  const arch = archBridgeHeight(x, z, radius);
  if (arch !== null) return arch;
  const stone = stoneBridgeHeight(x, z, radius);
  if (stone !== null) return stone;
  if (distanceToRiver(x, z) < RIVER_WIDTH / 2 + RIVER_BANK * 0.5) return null;

  // 보신각 축대 계단 (축대 앞면에서 바깥으로 내려감) · 축대 위
  const [bx, bz] = BELL_PLACE.center;
  const lz = z - bz;
  const stairsDown = lz - BELL_TERRACE.front; // 0 = 계단 맨 위
  // 계단은 양옆 돌 난간 안쪽에 몸이 다 들어가는 폭만, 난간 자리는 막힘 (옆으로 빠져나가지 않게)
  if (stairsDown >= 0 && stairsDown <= TERRACE_STAIRS_LENGTH) {
    const side = Math.abs(x - bx);
    if (side < BELL_TERRACE.stairsWidth / 2 - radius) return stairStepHeight(BELL_TERRACE.height, stairsDown);
    if (side < BELL_TERRACE.stairsWidth / 2 + STAIR_RAIL + radius) return null;
  }
  if (Math.abs(x - bx) <= BELL_TERRACE.halfWidth && lz >= -BELL_TERRACE.back && lz <= BELL_TERRACE.front) {
    const onPavilion = pavilionHeight(x - bx, lz, radius);
    if (onPavilion === undefined) return BELL_TERRACE.height;
    return onPavilion === null ? null : BELL_TERRACE.height + onPavilion;
  }

  // 소원등 광장 계단 · 위 (울타리 입구로만)
  const deck = deckLocal(x, z);
  const stairsLength = deckStairsLength();
  const stairsTop = SKY_DECK.radius - 0.1;
  const inCorridor = Math.abs(deck.across) < SKY_DECK.stairsWidth / 2 - radius && deck.along > 0;
  if (deck.along >= stairsTop && deck.along <= stairsTop + stairsLength) {
    if (inCorridor) return stairStepHeight(SKY_DECK.height, deck.along - stairsTop);
    if (Math.abs(deck.across) < SKY_DECK.stairsWidth / 2 + STAIR_RAIL + radius) return null; // 계단 양옆 난간
  }
  if (deck.r <= DECK_WALL_OUTER) {
    if (deck.r > DECK_FENCE_INNER && !inCorridor) return null; // 울타리
    return SKY_DECK.height;
  }
  // 돌 광장·돌길은 눈 바닥보다 살짝 높음 (VillageGround 광장 윗면 약 0.125 · 돌길 0.07) — 0 으로 두면 발이 돌판에 묻힘
  if (Math.hypot(x - PLAZA.center[0], z - PLAZA.center[1]) <= PLAZA.radius) return PLAZA_TOP;
  if (onStonePath(x, z)) return PATH_TOP;
  return 0;
}

/**
 * 종각 위 높이 (축대 윗면 기준) — 종각이 아닌 곳이면 undefined, 설 수 없는 곳(난간)이면 null.
 * 앞 계단은 칸마다 0.38m (한 걸음 0.4 안), 마루 1.9, 마루 밖 아래 기단 1.0
 */
function pavilionHeight(px: number, pz: number, radius: number): number | null | undefined {
  const ax = Math.abs(px);
  const P = PAVILION;
  // 앞 계단 (마루 앞 가장자리 ~ 계단 앞끝)
  if (ax < P.stepsHalfWidth - radius && pz >= P.stepsBackZ && pz <= P.stepsFrontZ) {
    const k = Math.min(P.stepCount - 1, Math.max(0, Math.floor((P.stepsFrontZ - pz) / P.stepDepth)));
    return (P.floor / P.stepCount) * (k + 1);
  }
  // 마루 — 둘레 난간에 몸이 걸리면 막힘 (앞쪽 계단 자리만 열림)
  if (ax <= P.upperHalfWidth && Math.abs(pz) <= P.upperHalfDepth) {
    const nearSide = ax > P.railHalfWidth - radius;
    const nearBack = pz < -(P.railHalfDepth - radius);
    const nearFront = pz > P.railHalfDepth - radius && ax > P.railOpenHalfWidth - radius;
    if (nearSide || nearBack || nearFront) return null;
    return P.floor;
  }
  if (ax <= P.lowerHalfWidth && Math.abs(pz) <= P.lowerHalfDepth) return P.lowerTop;
  return undefined;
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

/** 막혔을 때 비틀어 볼 각도 (라디안) — 작은 각도부터. 비튼 만큼 덜 감(cos) */
const SLIDE_ANGLES = [0.3, 0.6, 0.9, 1.2];

/**
 * (dx, dz) 만큼 걸으려 할 때 실제로 도착하는 곳. 막히면 가려던 방향에서 조금씩 비튼 방향을 차례로 시도해
 * 어떤 각도의 벽이든 벽을 따라 매끄럽게 미끄러진다.
 * (예전엔 "x 만 · z 만"을 번갈아 시도해, 비스듬한 돌다리 가장자리에서 지그재그로 버벅였다)
 * 큰 이동은 잘게 나눠 검사 (벽을 뚫고 지나가지 않게).
 */
export function moveCharacter(from: WalkPosition, dx: number, dz: number): WalkPosition {
  const dist = Math.hypot(dx, dz);
  if (dist < 1e-9) return from;
  const n = Math.max(1, Math.ceil(dist / WALK.subStep));
  const sx = dx / n;
  const sz = dz / n;
  let pos = from;
  for (let i = 0; i < n; i += 1) {
    let next = tryStep(pos, pos.x + sx, pos.z + sz);
    for (const a of SLIDE_ANGLES) {
      if (next) break;
      const c = Math.cos(a);
      for (const sign of [1, -1]) {
        const s = Math.sin(a * sign);
        const rx = (sx * Math.cos(a) - sz * s) * c;
        const rz = (sx * s + sz * Math.cos(a)) * c;
        next = tryStep(pos, pos.x + rx, pos.z + rz);
        if (next) break;
      }
    }
    if (!next) break;
    pos = next;
  }
  return pos;
}

/** 처음 위치 (발 높이 포함) */
export function spawnPosition(): WalkPosition {
  return { x: SPAWN[0], z: SPAWN[1], y: walkHeight(SPAWN[0], SPAWN[1]) ?? 0 };
}
