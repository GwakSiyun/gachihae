// 가까이 가면 버튼이 뜨는 자리 — 순수 함수 (테스트 대상)
// 소원등 광장(위 + 계단 아래에서 두 번째 칸부터) → [소원 날리기] · 강가 "소원등 띄우기" 팻말 → [소원 띄우기] · 보신각 종 앞 → [종 치기]
// 캐릭터 위치(PlayerController)는 매 프레임 바뀌지만, 자리가 바뀔 때만 화면(DOM)에 알린다.
import { RIVER_SIGN } from "../../components/scene/village/riverLanternLayout";
import { BELL_PLACE, CHARM_SHOP, FOOD_STALL, SKY_DECK, STEP, charmShopFrontX, deckEntranceAngle, deckStairsLength, foodStallFrontX } from "../../components/scene/village/places";

export type ZoneId = "deck" | "river" | "bell" | "charm" | "food";

/** 강가 팻말 둘레 반경 (m) */
const RIVER_SIGN_RADIUS = 3.2;

/**
 * 소원등 광장 자리 — 광장 위이거나, 입구 계단의 아래에서 두 번째 칸부터 위 (맨 아랫단·계단 앞 바닥에선 안 뜸).
 * 계단은 광장 가장자리(반지름 - 0.1)에서 바깥으로 STEP.depth 칸씩 내려감 (SkyDeck · walkable 과 같은 값)
 */
function nearDeck(x: number, z: number): boolean {
  const dx = x - SKY_DECK.center[0];
  const dz = z - SKY_DECK.center[1];
  if (Math.hypot(dx, dz) <= SKY_DECK.radius + 0.3) return true;
  const a = deckEntranceAngle();
  const along = dx * Math.cos(a) + dz * Math.sin(a);
  const across = -dx * Math.sin(a) + dz * Math.cos(a);
  const secondStepEnd = SKY_DECK.radius - 0.1 + deckStairsLength() - STEP.depth; // 맨 아랫단 바로 위 칸까지
  return along > 0 && along <= secondStepEnd && Math.abs(across) <= SKY_DECK.stairsWidth / 2 + 0.3;
}

/**
 * 보신각 종 앞 — 종각 앞 계단 5칸을 올라 마루 위에 서면 (마루: 보신각 중심 기준 가로 ±4.2 · 세로 ±3.4).
 * 축대 위 계단 앞에선 안 뜸 (계단을 올라가야 [종 치기])
 */
function nearBell(x: number, z: number): boolean {
  return Math.abs(x - BELL_PLACE.center[0]) <= 4.2 && Math.abs(z - BELL_PLACE.center[1]) <= 3.4;
}

/** 부적 상점 카운터 앞 — 카운터 앞면에서 3m, 가게 폭 + 0.6m (팻말 자리 포함) */
function nearCharm(x: number, z: number): boolean {
  const front = charmShopFrontX();
  return x >= front && x <= front + 3 && Math.abs(z - CHARM_SHOP.center[1]) <= CHARM_SHOP.halfWidth + 0.6;
}

/** 포장마차 카운터 앞 — 카운터 앞면에서 3m, 가게 폭 + 0.6m */
function nearFood(x: number, z: number): boolean {
  const front = foodStallFrontX();
  return x <= front && x >= front - 3 && Math.abs(z - FOOD_STALL.center[1]) <= FOOD_STALL.halfWidth + 0.6;
}

/** 지금 자리 (없으면 null) */
export function zoneAt(x: number, z: number): ZoneId | null {
  if (nearBell(x, z)) return "bell";
  if (nearCharm(x, z)) return "charm";
  if (nearFood(x, z)) return "food";
  if (nearDeck(x, z)) return "deck";
  if (Math.hypot(x - RIVER_SIGN.position[0], z - RIVER_SIGN.position[1]) <= RIVER_SIGN_RADIUS) return "river";
  return null;
}

// 자리 바뀜 알림 (장면 → 화면 버튼) — 같은 페이지 안 브라우저 이벤트
const ZONE_EVENT = "gachihae:zone";

export function emitZone(zone: ZoneId | null): void {
  window.dispatchEvent(new CustomEvent<ZoneId | null>(ZONE_EVENT, { detail: zone }));
}

function isZone(value: unknown): value is ZoneId | null {
  return value === null || value === "deck" || value === "river" || value === "bell" || value === "charm" || value === "food";
}

export function onZone(handler: (zone: ZoneId | null) => void): () => void {
  const listener = (e: Event): void => {
    const detail: unknown = (e as CustomEvent<unknown>).detail;
    if (isZone(detail)) handler(detail);
  };
  window.addEventListener(ZONE_EVENT, listener);
  return (): void => window.removeEventListener(ZONE_EVENT, listener);
}
