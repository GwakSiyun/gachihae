// 마을 채우기(소나무·길가 석등) 배치 — 순수 함수 (테스트 대상)
// 콘셉트 이미지처럼 빈 눈밭을 눈 덮인 소나무와 석등으로 채운다. 장소·길·강·나중 버전 자리는 피한다.
import { PLAZA } from "./ground";
import {
  BELL_PLACE,
  BELL_TERRACE,
  CHARM_SIGN,
  FOOD_SIGN,
  DECK_SIGN,
  RESERVED_SPOTS,
  SKY_DECK,
  BELL_DECK_PATH_HALF,
  bellDeckPath,
  bellTerraceStairsBottom,
  charmShopPath,
  foodStallPath,
  deckEntranceAngle,
  deckPath,
  deckStairsLength,
  type PathSegment,
  type Vec2,
} from "./places";
import { RIVER_BANK, RIVER_WIDTH, bellPathAroundBridge, deckStoneBridge, distanceToRiver, segmentEnds } from "./riverLayout";

/** 고정 시드 난수 — 새로고침해도 나무 위치가 같게 */
export function seeded(seed: number): () => number {
  let s = seed;
  return (): number => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function distanceToSegment(px: number, pz: number, a: Vec2, b: Vec2): number {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / len2));
  return Math.hypot(px - (a[0] + t * dx), pz - (a[1] + t * dz));
}

function nearPath(x: number, z: number, path: PathSegment, halfWidth: number): boolean {
  const [a, b] = segmentEnds(path);
  return distanceToSegment(x, z, a, b) < halfWidth;
}

/**
 * 장식(나무·석등)을 놓으면 안 되는 곳인지 — margin 은 물체 반지름만큼 더 비우는 여유.
 * 광장 · 소원등 광장(+계단) · 보신각 축대(+계단) · 강 · 돌길 · 팻말 · 나중 버전 자리 · 카메라 바로 앞
 */
export function isBlocked(x: number, z: number, margin: number): boolean {
  if (Math.hypot(x - PLAZA.center[0], z - PLAZA.center[1]) < PLAZA.radius + margin) return true;
  const deckReach = SKY_DECK.radius + deckStairsLength();
  if (Math.hypot(x - SKY_DECK.center[0], z - SKY_DECK.center[1]) < SKY_DECK.radius + margin) return true;
  // 소원등 광장 계단 앞 (입구 방향 쪽)
  const a = deckEntranceAngle();
  const stairsTip: Vec2 = [SKY_DECK.center[0] + Math.cos(a) * deckReach, SKY_DECK.center[1] + Math.sin(a) * deckReach];
  if (distanceToSegment(x, z, SKY_DECK.center, stairsTip) < SKY_DECK.stairsWidth / 2 + 1 + margin) return true;
  // 보신각 축대 + 계단
  const [bx, bz] = BELL_PLACE.center;
  if (
    x > bx - BELL_TERRACE.halfWidth - margin &&
    x < bx + BELL_TERRACE.halfWidth + margin &&
    z > bz - BELL_TERRACE.back - margin &&
    z < bz + bellTerraceStairsBottom() + margin
  ) {
    return true;
  }
  if (distanceToRiver(x, z) < RIVER_WIDTH / 2 + RIVER_BANK + margin) return true;
  for (const seg of bellPathAroundBridge()) if (nearPath(x, z, seg, 1.1 + 0.4 + margin)) return true;
  if (nearPath(x, z, deckPath(), 0.75 + 0.4 + margin)) return true;
  if (nearPath(x, z, bellDeckPath(), BELL_DECK_PATH_HALF + 0.4 + margin)) return true;
  if (nearPath(x, z, charmShopPath(), 0.75 + 0.4 + margin)) return true;
  if (nearPath(x, z, foodStallPath(), 0.75 + 0.4 + margin)) return true;
  if (Math.hypot(x - FOOD_SIGN.position[0], z - FOOD_SIGN.position[1]) < FOOD_SIGN.halfWidth + 0.5 + margin) return true;
  if (Math.hypot(x - CHARM_SIGN.position[0], z - CHARM_SIGN.position[1]) < CHARM_SIGN.halfWidth + 0.5 + margin) return true;
  if (Math.hypot(x - DECK_SIGN.position[0], z - DECK_SIGN.position[1]) < DECK_SIGN.halfWidth + 0.5 + margin) return true;
  for (const [rx, rz] of [RESERVED_SPOTS.charmShop, RESERVED_SPOTS.foodStall]) {
    if (Math.hypot(x - rx, z - rz) < 4 + margin) return true;
  }
  // 카메라(0, 13) 앞 시야는 비움
  if (z > 7 && Math.abs(x) < 6) return true;
  return false;
}

export interface TreeSpot {
  x: number;
  z: number;
  scale: number;
  rotation: number;
  /** round = 층층이 둥근 눈 소나무 / fir = 뾰족한 전나무 — 대부분 둥글게 (콘셉트 이미지) */
  kind: "round" | "fir";
}



const TREE_RADIUS = 1.3; // 기본 크기 나무가 차지하는 반지름 (둥근 소나무 잎 덩어리 기준)

/**
 * 나무 자리 — 무작위지만 "보기 좋게":
 * 1) 고르게 퍼진 무작위(블루 노이즈): 후보 여러 개 중 기존 나무와 가장 먼 자리를 골라, 한쪽에 뭉치거나 빈 데가 생기지 않게
 * 2) 가운데 시야(광장→보신각)만 비우고, 장소 사이 빈 눈밭에도 듬성듬성 (가장자리로 갈수록 더 빽빽)
 *    (예전엔 마을 중심 반경 전체를 비워 보신각 옆·강가가 허전했다)
 * 3) 멀리 있는 나무일수록 크게 (원근감 + 뒤쪽 숲의 존재감)
 * 4) 가끔 2~3그루가 가까이 모인 작은 무리 (자연스러움)
 * 장소·길·강·나중 자리는 피한다. 시드가 같으면 늘 같은 배치.
 */
const TREE_COUNT = 58;
const VILLAGE_CENTER: Vec2 = [0, -10];

/** 0~1 사이 부드러운 계단 */
function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/** 이 자리에 나무가 들어설 확률 — 가운데 시야는 0, 마을 안 빈 곳은 절반쯤, 가장자리는 1 */
export function treeDensity(x: number, z: number): number {
  if (inSightline(x, z, 0)) return 0;
  const d = Math.hypot((x - VILLAGE_CENTER[0]) * 0.85, z - VILLAGE_CENTER[1]);
  return 0.5 + 0.5 * smoothstep(12, 24, d);
}

/** 둥근 소나무·전나무 섞는 비율 (전나무 쪽) */
export const FIR_RATIO = 0.4;

/** 가운데 시야 — 카메라에서 광장·다리를 지나 보신각까지 보이는 띠. 나무는 여기에 안 둔다 */
export function inSightline(x: number, z: number, margin: number): boolean {
  return Math.abs(x) < 7 + margin && z > -16 - margin && z < 9 + margin;
}

export function placeTrees(seed: number): TreeSpot[] {
  const rand = seeded(seed);
  const trees: TreeSpot[] = [];
  const minGap = (a: number, b: number): number => (a + b) * TREE_RADIUS * 0.9;
  for (let round = 0; trees.length < TREE_COUNT && round < TREE_COUNT * 12; round++) {
    // 후보 8개 중 "기존 나무와 가장 먼" 자리 (블루 노이즈 — 고르게 퍼짐)
    let best: { x: number; z: number; far: number } | null = null;
    for (let c = 0; c < 8; c++) {
      const x = -32 + rand() * 64;
      const z = -40 + rand() * 52;
      if (rand() > treeDensity(x, z)) continue;
      const far = trees.reduce((m, t) => Math.min(m, Math.hypot(t.x - x, t.z - z)), Infinity);
      if (!best || far > best.far) best = { x, z, far };
    }
    if (!best) continue;
    const dist = Math.hypot(best.x - VILLAGE_CENTER[0], best.z - VILLAGE_CENTER[1]);
    const scale = 0.8 + smoothstep(10, 30, dist) * 0.55 + rand() * 0.2;
    const spots: [number, number, number][] = [[best.x, best.z, scale]];
    // 가끔 곁에 작은 나무 1~2그루 (작은 무리)
    if (rand() < 0.3) {
      const extra = 1 + Math.floor(rand() * 2);
      for (let k = 0; k < extra; k++) {
        const ang = rand() * Math.PI * 2;
        const r = (scale + 0.8) * TREE_RADIUS * 1.0;
        spots.push([best.x + Math.cos(ang) * r, best.z + Math.sin(ang) * r, scale * (0.65 + rand() * 0.15)]);
      }
    }
    for (const [x, z, sc] of spots) {
      if (isBlocked(x, z, TREE_RADIUS * sc)) continue;
      if (inSightline(x, z, TREE_RADIUS * sc * 0.5)) continue;
      if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < minGap(t.scale, sc))) continue;
      // 고루 섞기: 가장 가까운 나무와 다른 종류가 될 확률을 높여 같은 종류끼리만 뭉치지 않게
      const nearest = trees.reduce<TreeSpot | null>(
        (m, t) => (!m || Math.hypot(t.x - x, t.z - z) < Math.hypot(m.x - x, m.z - z) ? t : m),
        null,
      );
      const firChance = nearest ? (nearest.kind === "fir" ? FIR_RATIO * 0.5 : FIR_RATIO * 1.4) : FIR_RATIO;
      const kind: TreeSpot["kind"] = rand() < firChance ? "fir" : "round";
      trees.push({ x, z, scale: sc, rotation: rand() * Math.PI * 2, kind });
    }
  }
  return trees;
}

/** 석등끼리 최소 간격 — 이보다 가까우면 뒤에 놓을 것을 뺀다 (예전엔 다리 앞 석등 둘이 겹쳐 보였다) */
export const LANTERN_MIN_GAP = 1.6;

/** 소원등 돌길 돌다리 건너편 끝: 다리 난간 끝에서 길 따라 앞으로 · 길 가운데 선에서 양옆으로 (석등 한 쌍) */
const BRIDGE_END_LANTERN_ALONG = 1.2;
const BRIDGE_END_LANTERN_SIDE = 1.35;
/** 광장 둘레 오른쪽 뒤(−65°) 석등은 소원등 돌길 시작과 겹쳐서 빼고, 대신 돌다리 끝에 한 쌍으로 세운다 */
const PLAZA_ANGLE_MOVED_TO_BRIDGE = -65;

/** 소원등 돌길 돌다리 끝(광장 반대쪽) 길 양옆 석등 한 쌍 — 길 가운데 선을 기준으로 좌우 대칭 */
export function deckBridgeEndLanterns(): [Vec2, Vec2] {
  const rot = deckPath().rotationY;
  const [, end] = segmentEnds(deckStoneBridge());
  const along: Vec2 = [Math.sin(rot), Math.cos(rot)];
  const side: Vec2 = [Math.cos(rot), -Math.sin(rot)];
  const at = (s: number): Vec2 => [
    end[0] + along[0] * BRIDGE_END_LANTERN_ALONG + side[0] * s * BRIDGE_END_LANTERN_SIDE,
    end[1] + along[1] * BRIDGE_END_LANTERN_ALONG + side[1] * s * BRIDGE_END_LANTERN_SIDE,
  ];
  return [at(1), at(-1)];
}

/** 길가 석등 — 광장 둘레 + (2.5m 넘는 돌길 토막이면) 돌길 양옆. 너무 가까운 것끼리는 하나만 */
export function pathLanternSpots(): Vec2[] {
  const candidates: Vec2[] = [];
  const SIDE = 1.1 + 0.8; // 돌길 반폭 + 여유
  for (const seg of bellPathAroundBridge()) {
    if (seg.length < 2.5) continue; // 다리 앞 짧은 토막엔 안 세움 (광장 둘레 석등과 겹침)
    const [a, b] = segmentEnds(seg);
    const n = Math.max(1, Math.floor(seg.length / 3));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const x = a[0] + (b[0] - a[0]) * t;
      const z = a[1] + (b[1] - a[1]) * t;
      for (const s of [-1, 1]) candidates.push([x + s * SIDE, z]);
    }
  }
  // 광장 둘레 6개 — 좌우 대칭 3쌍: 보신각 돌길 양옆(뒤) · 양옆 · 앞 양쪽
  // 각도는 x 축 기준, -z(뒤)가 270°. 짝은 (θ, 180° - θ) 로 거울 대칭
  const deg = Math.PI / 180;
  const half = [-65, -20, 50]; // 오른쪽 쪽 각도: 뒤(돌길 옆) · 옆(왼쪽은 부적 상점 돌길 오른쪽 200°, 길 왼쪽 160° 자리는 부적 팻말) · 앞
  const angles = half.flatMap((a) => [a * deg, (180 - a) * deg]).filter((ang) => Math.abs(ang - PLAZA_ANGLE_MOVED_TO_BRIDGE * deg) > 1e-9);
  for (const ang of angles) {
    candidates.push([PLAZA.center[0] + Math.cos(ang) * (PLAZA.radius + 0.7), PLAZA.center[1] + Math.sin(ang) * (PLAZA.radius + 0.7)]);
  }
  candidates.push(...deckBridgeEndLanterns());
  const spots: Vec2[] = [];
  for (const c of candidates) {
    if (spots.some((p) => Math.hypot(p[0] - c[0], p[1] - c[1]) < LANTERN_MIN_GAP)) continue;
    spots.push(c);
  }
  return spots;
}
