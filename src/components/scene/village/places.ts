// 마을 장소 배치 — 순수 데이터·함수 (테스트 대상). 장소는 PR 하나에 하나씩 추가한다.
// 좌표: (x, z), -z 가 북쪽. 광장(PLAZA)에서 각 장소로 돌길이 난다.
// 배치는 사용자 콘셉트 이미지 기준 (2026-12-01 확정):
//   맨 뒤 가운데 보신각 / 광장과 보신각 사이를 가로지르는 강+다리(다음 PR) / 오른쪽 가운데 소원등 날리기
//   맨 앞 가운데 돌 광장 / 왼쪽 앞 부적 상점·오른쪽 앞 떡국 가게(나중 버전, 자리만 비워 둠)
import { PLAZA } from "./ground";

export type Vec2 = readonly [number, number];

/** 계단 한 칸 치수 (마을 공용) */
export const STEP = { height: 0.3, depth: 0.45 };

/** 높이를 계단 몇 칸으로 오르는지 */
export function stepsFor(height: number): number {
  return Math.ceil(height / STEP.height - 1e-9);
}

/** 소원등 날리기 광장 — 오른쪽 가운데, 돌 축대 위 둥근 광장(콘셉트 이미지). v1 에서 유일하게 열린 장소 */
// 앞(카메라 쪽)으로 강이 지나가도록 광장과 사이를 넓게 (돌길 위에 돌다리가 놓일 자리)
export const SKY_DECK = { center: [13, -13] as Vec2, radius: 3.6, height: 1.2, stairsWidth: 2.2 };

/**
 * "소원등 날리기" 팻말 자리 — 계단 왼쪽(보신각 쪽) 석등 너머 눈 바닥. 광장 입구 방향 기준으로 계산해서 광장을 옮기면 같이 따라감.
 * (2026-12-03 광장을 (12,-9) → (13,-13) 으로 옮겨 보신각 축대와 사이에 길이 지나가게 함)
 */
export const DECK_SIGN = ((): { position: Vec2; rotationY: number; halfWidth: number } => {
  const a = Math.atan2(PLAZA.center[1] - SKY_DECK.center[1], PLAZA.center[0] - SKY_DECK.center[0]) + 0.7;
  const r = SKY_DECK.radius + 2.2;
  return {
    position: [SKY_DECK.center[0] + Math.cos(a) * r, SKY_DECK.center[1] + Math.sin(a) * r],
    rotationY: -0.15,
    halfWidth: 0.875,
  };
})();

/** 소원등 광장 계단 길이 (광장 가장자리에서 바깥으로) */
export function deckStairsLength(): number {
  return stepsFor(SKY_DECK.height) * STEP.depth;
}

/** 나중 버전 자리 (지금은 비워 둠 — 나무·석등도 여기엔 안 놓음) */
export const RESERVED_SPOTS = {
  charmShop: [-12, 2] as Vec2, // 부적 상점
  foodStall: [12, 5] as Vec2, // 포장마차 (떡국·만두) — 광장 오른쪽, 강(z≈-1)보다 앞쪽
};

/**
 * 부적 상점 — 돌 광장 바로 왼쪽, 광장 가운데와 같은 줄(z)에 앞면(카운터)이 +x(광장 쪽)를 봄.
 * 광장 가운데 → 가게 가운데가 한 직선이라, 광장에서 걸어오면 가게가 정면에 있고 돌길도 똑바르다.
 * halfDepth: x 반폭(깊이) · halfWidth: z 반폭(가로) · counter: 앞으로 튀어나온 카운터 깊이
 */
export const CHARM_SHOP = {
  center: RESERVED_SPOTS.charmShop,
  halfDepth: 1.7,
  halfWidth: 2.3,
  counter: 0.5,
};

/** 카운터 앞면 x — 손님이 서는 쪽 (돌길 끝) */
export function charmShopFrontX(): number {
  return CHARM_SHOP.center[0] + CHARM_SHOP.halfDepth + CHARM_SHOP.counter;
}

/** 부적 상점 안내 팻말 — 돌길 왼쪽(+z) 광장 둘레, 광장 석등이 있던 자리(160°). 석등은 길 오른쪽으로 옮김 (decorLayout) */
export const CHARM_SIGN = {
  position: [
    PLAZA.center[0] + Math.cos((160 * Math.PI) / 180) * (PLAZA.radius + 0.7),
    PLAZA.center[1] + Math.sin((160 * Math.PI) / 180) * (PLAZA.radius + 0.7),
  ] as Vec2,
  rotationY: Math.PI / 2,
  halfWidth: 0.875,
};

/** 돌 광장 가장자리 → 가게 카운터 앞 돌길 — 광장 가운데와 같은 줄을 따라 똑바로. 시작은 광장 돌판 밑으로 0.6m 넣고(모서리가 광장 둘레 밖으로 안 삐져나오게), 끝은 카운터 밑까지 넣어 카운터 앞에 눈 틈이 안 보이게 */
export function charmShopPath(): PathSegment {
  return pathBetween(PLAZA.center, PLAZA.radius - 0.6, [CHARM_SHOP.center[0] + CHARM_SHOP.halfDepth, CHARM_SHOP.center[1]], 0);
}

/**
 * 포장마차(떡국·만두) — 돌 광장 오른쪽 앞, 앞면(카운터)이 -x(광장 쪽)를 봄. 돌길은 가게 앞면에 수직으로 똑바로 온다.
 * (오른쪽엔 강이 z≈-1 까지 굽어 들어와서 부적 상점처럼 광장 가운데 줄(z=2)에 못 두고 앞쪽 z=5 에 둠)
 * halfDepth: x 반폭(깊이) · halfWidth: z 반폭(가로) · counter: 앞으로 튀어나온 카운터 깊이
 */
export const FOOD_STALL = {
  center: RESERVED_SPOTS.foodStall,
  halfDepth: 1.7,
  halfWidth: 2.3,
  counter: 0.5,
};

/** 카운터 앞면 x — 손님이 서는 쪽 (돌길 끝) */
export function foodStallFrontX(): number {
  return FOOD_STALL.center[0] - FOOD_STALL.halfDepth - FOOD_STALL.counter;
}

/** 포장마차 안내 팻말 — 길 시작점 왼쪽(광장에서 가게를 볼 때 왼쪽 = -z), 광장 가장자리 가까이. 오른쪽(+z)엔 광장 석등. 광장 쪽을 봄 */
export const FOOD_SIGN = {
  position: [PLAZA.center[0] + PLAZA.radius + 0.7, FOOD_STALL.center[1] - 2.0] as Vec2,
  rotationY: -Math.PI / 2,
  halfWidth: 0.875,
};

/** 돌 광장 가장자리 → 포장마차 카운터 앞 돌길 — x 방향으로 똑바로 (시작은 광장 돌판 밑 0.6m, 끝은 카운터 밑) */
export function foodStallPath(): PathSegment {
  const z = FOOD_STALL.center[1];
  const dz = z - PLAZA.center[1];
  const startX = PLAZA.center[0] + Math.sqrt(PLAZA.radius * PLAZA.radius - dz * dz) - 0.6;
  const endX = FOOD_STALL.center[0] - FOOD_STALL.halfDepth;
  return { center: [(startX + endX) / 2, z], rotationY: Math.PI / 2, length: endX - startX };
}

/**
 * 보신각 자리 — 맨 뒤 정가운데. 계단(앞)이 +z(카메라 쪽). 광장과 보신각 사이로 강이 지나갈 자리를 둔다.
 * footprint: 보신각 모델 기준 아래 기단 가로 10.4·세로 8.6, 계단 앞끝 +5.65, 석등·팻말 +6.3 (BellPavilion·BosingakPlace)
 */
export const BELL_PLACE = {
  center: [0, -22] as Vec2,
  halfWidth: 5.2,
  halfDepth: 4.3,
  /** 계단 맨 아래 앞끝 (보신각 중심 기준 +z) */
  stairsFront: 5.65,
  /** 석등·팻말이 서는 줄 (보신각 중심 기준 +z) */
  frontRow: 6.3,
};

/**
 * 보신각 돌 축대 — 보신각·석등·팻말이 모두 올라가는 높은 단 (콘셉트 이미지처럼 높이 올려 마을을 내려다봄).
 * 앞면 가운데 긴 계단으로 오른다. 값은 보신각 중심 기준.
 */
export const BELL_TERRACE = { height: 2.4, halfWidth: 7, back: 5.5, front: 7.2, stairsWidth: 3.8 };

/** 보신각 축대 계단 맨 아래 앞끝 (보신각 중심 기준 +z) */
export function bellTerraceStairsBottom(): number {
  return BELL_TERRACE.front + stepsFor(BELL_TERRACE.height) * STEP.depth;
}

/** 돌 광장 가장자리 → 보신각 축대 계단 맨 아래 돌길 */
export function bellPath(): PathSegment {
  const front: Vec2 = [BELL_PLACE.center[0], BELL_PLACE.center[1] + bellTerraceStairsBottom()];
  return pathBetween(PLAZA.center, PLAZA.radius, front, 0);
}

/** 두 점 사이 돌길 — 가운데 위치·방향·길이 */
export interface PathSegment {
  center: Vec2;
  /** 세로축 회전 (상자의 길이 방향이 a→b 를 향하게) */
  rotationY: number;
  length: number;
}

/** 광장 가장자리에서 장소 가장자리까지 (원 안쪽까지 길이 들어가지 않게) */
export function pathBetween(a: Vec2, aRadius: number, b: Vec2, bRadius: number): PathSegment {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const dist = Math.hypot(dx, dz);
  const ux = dx / dist;
  const uz = dz / dist;
  const start: Vec2 = [a[0] + ux * aRadius, a[1] + uz * aRadius];
  const end: Vec2 = [b[0] - ux * bRadius, b[1] - uz * bRadius];
  return {
    center: [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2],
    rotationY: Math.atan2(dx, dz),
    length: Math.max(0, dist - aRadius - bRadius),
  };
}

/** 소원등 광장 입구가 바라보는 각도 (광장 쪽) — 울타리는 이 방향을 비워 둔다 */
export function deckEntranceAngle(): number {
  return Math.atan2(PLAZA.center[1] - SKY_DECK.center[1], PLAZA.center[0] - SKY_DECK.center[0]);
}

/** 울타리 기둥 위치 (입구 쪽 ±gap 라디안은 비움) */
export function deckFencePosts(count: number, gap: number): Vec2[] {
  const entrance = deckEntranceAngle();
  const r = SKY_DECK.radius - 0.2;
  const posts: Vec2[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const diff = Math.atan2(Math.sin(a - entrance), Math.cos(a - entrance));
    if (Math.abs(diff) < gap) continue;
    posts.push([SKY_DECK.center[0] + Math.cos(a) * r, SKY_DECK.center[1] + Math.sin(a) * r]);
  }
  return posts;
}

/**
 * 울타리 가로대 — 이웃한 기둥 사이를 잇는 선분들. 입구(기둥이 빠진 틈)는 잇지 않는다.
 * posts 는 deckFencePosts 결과(각도 순서). 반환: 가운데·방향·길이
 */
export function deckFenceRails(posts: readonly Vec2[]): PathSegment[] {
  const rails: PathSegment[] = [];
  if (posts.length < 2) return rails;
  const [cx, cz] = SKY_DECK.center;
  const angleOf = ([x, z]: Vec2): number => Math.atan2(z - cz, x - cx);
  // 기둥 사이 보통 간격 = 가장 흔한(가장 작은) 각도 차
  const steps: number[] = [];
  for (let i = 0; i < posts.length; i++) {
    const a = posts[i];
    const b = posts[(i + 1) % posts.length];
    if (!a || !b) continue;
    const d = angleOf(b) - angleOf(a);
    steps.push(((d % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2));
  }
  const normal = Math.min(...steps);
  for (let i = 0; i < posts.length; i++) {
    const a = posts[i];
    const b = posts[(i + 1) % posts.length];
    const step = steps[i];
    if (!a || !b || step === undefined) continue;
    if (step > normal * 1.5) continue; // 입구 틈
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    rails.push({ center: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], rotationY: Math.atan2(dx, dz), length: Math.hypot(dx, dz) });
  }
  return rails;
}

/** 돌 광장 가장자리 → 소원등 광장 계단 맨 아래 돌길 */
/** 돌길 끝을 계단 첫 칸 밑으로 이만큼 더 넣음 (m) — 계단 앞에서 길이 끊겨 보이지 않게 */
export const PATH_UNDER_STAIRS = 0.4;

export function deckPath(): PathSegment {
  return pathBetween(PLAZA.center, PLAZA.radius, SKY_DECK.center, SKY_DECK.radius + deckStairsLength() - PATH_UNDER_STAIRS);
}

/** 입구 석등이 계단 맨 아래(바깥 끝)에서 광장 쪽으로 물러나 서는 거리 — 돌다리 끝 석등 한 쌍과 겹쳐 보이지 않게 */
const ENTRANCE_LANTERN_SETBACK = 0.75;
/** 입구 석등이 계단 가운데 선에서 옆으로 떨어진 거리 — 계단 반폭(1.1) + 난간 + 석등 밑돌 반지름 */
const ENTRANCE_LANTERN_SIDE = 1.75;

/** 입구 양옆 석등 두 개 — 계단 양옆 바닥 (계단 맨 아래보다 조금 안쪽, 광장 벽 쪽) */
export function deckEntranceLanterns(): [Vec2, Vec2] {
  const a = deckEntranceAngle();
  const d = SKY_DECK.radius + deckStairsLength() - ENTRANCE_LANTERN_SETBACK;
  const axis: Vec2 = [Math.cos(a), Math.sin(a)];
  const perp: Vec2 = [-Math.sin(a), Math.cos(a)];
  const at = (s: number): Vec2 => [
    SKY_DECK.center[0] + axis[0] * d + perp[0] * s * ENTRANCE_LANTERN_SIDE,
    SKY_DECK.center[1] + axis[1] * d + perp[1] * s * ENTRANCE_LANTERN_SIDE,
  ];
  return [at(1), at(-1)];
}

/**
 * 보신각 ↔ 소원등 광장 돌길 — 보신각 축대 계단 맨 아래(보신각 돌길이 끝나는 곳)에서 소원등 광장 계단 맨 아래까지.
 * 보신각 축대와 소원등 광장 사이 눈 바닥을 지나감 (강은 건너지 않음)
 */
export function bellDeckPath(): PathSegment {
  // 양 끝 모두 계단 첫 칸 밑으로 조금 들어가게 (끊겨 보이지 않게)
  const start: Vec2 = [BELL_PLACE.center[0], BELL_PLACE.center[1] + bellTerraceStairsBottom() - PATH_UNDER_STAIRS];
  const a = deckEntranceAngle();
  const reach = SKY_DECK.radius + deckStairsLength() - PATH_UNDER_STAIRS;
  const tip: Vec2 = [SKY_DECK.center[0] + Math.cos(a) * reach, SKY_DECK.center[1] + Math.sin(a) * reach];
  return pathBetween(start, 0, tip, 0);
}

/** 보신각 ↔ 소원등 광장 돌길 반폭 */
export const BELL_DECK_PATH_HALF = 0.75;
