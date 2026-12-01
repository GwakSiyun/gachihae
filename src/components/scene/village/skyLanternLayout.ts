// 하늘 등불 자리 — 순수 함수 (테스트 대상)
// 소원 id 마다 늘 같은 자리(새로고침해도 같음). 소원등 날리기 광장 위 하늘에 넓게 퍼져 떠 있다.
// 내 등불은 광장에서 출발해 이 자리까지 천천히 떠오른다.
import { BELL_PLACE, BELL_TERRACE, SKY_DECK } from "./places";

export const SKY_LANTERN_AREA = {
  /** 소원등 광장 위쪽 중심 (조금 뒤·왼쪽으로 — 화면 가운데 하늘 쪽) */
  center: [SKY_DECK.center[0] - 4, SKY_DECK.center[1] - 6] as const,
  minRadius: 2,
  maxRadius: 16,
  // 제목을 왼쪽 위로 옮겨 가운데 위 하늘이 비었으니 넉넉히 (예전 7~19m 는 가운데 위 제목에 가렸다)
  minHeight: 7,
  maxHeight: 16,
};

/** 정수 → 0~1 (같은 수면 늘 같은 값) */
function hash01(n: number, salt: number): number {
  const v = Math.sin(n * 12.9898 + salt * 78.233) * 43758.5453;
  return v - Math.floor(v);
}

export interface SkySlot {
  x: number;
  y: number;
  z: number;
  /** 흔들림 위상 (등불마다 다르게) */
  phase: number;
}

/** 보신각 지붕 꼭대기보다 이만큼 위 (보신각 위를 지나는 등불이 지붕에 박히지 않게) */
export const ABOVE_BELL_ROOF = 11;

/** 점이 보신각 축대 위(하늘에서 내려다본 범위)인지 */
export function overBellPavilion(x: number, z: number): boolean {
  const [bx, bz] = BELL_PLACE.center;
  return (
    Math.abs(x - bx) < BELL_TERRACE.halfWidth + 0.5 &&
    z > bz - BELL_TERRACE.back - 0.5 &&
    z < bz + BELL_TERRACE.front + 0.5
  );
}

/** 소원 id → 하늘 자리. 같은 id 는 늘 같은 자리 */
export function skySlot(id: number): SkySlot {
  const a = SKY_LANTERN_AREA;
  const angle = hash01(id, 1) * Math.PI * 2;
  // 반지름은 제곱근 분포 → 넓이 기준으로 고르게
  const r = a.minRadius + Math.sqrt(hash01(id, 2)) * (a.maxRadius - a.minRadius);
  const x = a.center[0] + Math.cos(angle) * r;
  const z = a.center[1] + Math.sin(angle) * r * 0.7;
  let y = a.minHeight + hash01(id, 3) * (a.maxHeight - a.minHeight);
  if (overBellPavilion(x, z)) y = Math.max(y, ABOVE_BELL_ROOF);
  return { x, y, z, phase: hash01(id, 4) * Math.PI * 2 };
}

/** 내 등불이 떠오르는 시간(초) */
export const RISE_SECONDS = 7;

/** 떠오르는 중인 위치 — 소원등 광장 위(출발)에서 하늘 자리까지, 처음엔 천천히 → 빨라졌다 → 천천히 */
export function risingPosition(slot: SkySlot, elapsed: number): { x: number; y: number; z: number; done: boolean } {
  const start = { x: SKY_DECK.center[0], y: SKY_DECK.height + 0.8, z: SKY_DECK.center[1] };
  const p = Math.max(0, Math.min(1, elapsed / RISE_SECONDS));
  const e = p * p * (3 - 2 * p);
  // 올라가는 동안 살짝 좌우로 흔들림
  const sway = Math.sin(elapsed * 1.3) * 0.3 * (1 - p);
  return {
    x: start.x + (slot.x - start.x) * e + sway,
    y: start.y + (slot.y - start.y) * e,
    z: start.z + (slot.z - start.z) * e,
    done: p >= 1,
  };
}
