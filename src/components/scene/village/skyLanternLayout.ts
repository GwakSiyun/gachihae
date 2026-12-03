// 하늘 등불 자리 — 순수 함수 (테스트 대상)
// 소원 id 마다 늘 같은 자리(새로고침해도 같음). 소원등 날리기 광장 위 하늘에 넓게 퍼져 떠 있다.
// 내 등불은 광장에서 출발해 이 자리까지 천천히 떠오른다.
import { VILLAGE_CAMERA } from "./camera";
import { PLAZA } from "./ground";

/** 돌 광장 중심에서 이 반경 안 하늘엔 등불을 두지 않음 (m) */
export const PLAZA_CLEAR = 7;
import { BELL_PLACE, BELL_TERRACE, SKY_DECK } from "./places";

/**
 * 등불 높이는 "고정 높이 범위"가 아니라 "카메라에서 올려다보는 각도"로 정한다.
 * 예전 7~16m 고정 범위는 카메라 가까이 높이 뜬 등불이 화면 위로 벗어났다 (PC 가로 화면은 위쪽 하늘이 좁음).
 * 각도 범위: 아래 MIN_ELEVATION ~ 위는 화면 맨 위 가장자리(화각에 따라 다름)보다 조금 아래.
 */
export const SKY_LANTERN_AREA = {
  /** 소원등 광장 위쪽 중심 (조금 뒤·왼쪽으로 — 화면 가운데 하늘 쪽) */
  // 마을 하늘 가운데쯤(보신각·소원등 광장·강 사이) 고정 — 소원등 광장 기준이었더니 광장을 북쪽으로 옮길 때 보신각 쪽으로 끌려가 등불이 몰렸다 (2026-12-03)
  center: [6, -11] as const,
  minRadius: 2,
  maxRadius: 16,
  /** 수평선 아래 3° (나무·지붕 위로는 뜨게 아래 높이 하한도 둠) */
  minElevationDeg: -3,
  /** 아무리 낮아도 이 높이보다는 위 (나무 꼭대기 약 5m) */
  minHeight: 6,
  /** 화면 맨 위 가장자리에서 이만큼 아래까지만 (빛 번짐이 잘리지 않게) */
  topMarginDeg: 1.5,
};

/**
 * 화면 위쪽 버튼 줄 높이(CSS px) — 제목·[내 소원](왼쪽 위), [의견 보내기](오른쪽 위).
 * 등불은 이 줄보다 아래 하늘에만 띄운다 (폰에서 버튼과 등불이 겹쳐 보이던 문제, 2026-12-02).
 * 위쪽 UI 를 바꾸면 이 값도 같이 본다.
 */
export const TOP_UI_SAFE_PX = 120;

/** 버튼 줄 여백을 적용할 화면 폭 기준 — 이보다 좁으면(폰) 등불이 화면 폭 전체에 퍼져 구석 버튼과 겹친다 */
export const NARROW_SCREEN_PX = 768;

/**
 * 등불 높이 상한을 화면 맨 위에서 몇 px 내릴지.
 * 폰(좁은 화면)만 버튼 줄만큼 내린다. PC(넓은 화면)는 버튼이 양쪽 구석이고 등불은 가운데 하늘이라 겹치지 않고,
 * 원래 위쪽 하늘이 좁아서(수평선 위 약 4°) 120px 을 빼면 하늘이 없어진다.
 */
export function topUiOffsetPx(viewportWidthPx: number): number {
  return viewportWidthPx < NARROW_SCREEN_PX ? TOP_UI_SAFE_PX : 0;
}

const toRad = (deg: number): number => (deg * Math.PI) / 180;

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

/** 점이 보신각 축대 위(하늘에서 내려다본 범위)인지 */
export function overBellPavilion(x: number, z: number): boolean {
  const [bx, bz] = BELL_PLACE.center;
  return (
    Math.abs(x - bx) < BELL_TERRACE.halfWidth + 0.5 &&
    z > bz - BELL_TERRACE.back - 0.5 &&
    z < bz + BELL_TERRACE.front + 0.5
  );
}

/** 가장 높이 띄울 수 있는 각도(도) — 화면 맨 위 가장자리 각도에서 여유를 뺀 값 */
export function maxElevationDeg(topEdgeDeg: number): number {
  return Math.max(SKY_LANTERN_AREA.minElevationDeg + 2, topEdgeDeg - SKY_LANTERN_AREA.topMarginDeg);
}

/** 카메라에서 수평 거리 dist 만큼 떨어진 곳을 elevationDeg 각도로 올려다볼 때의 높이 */
export function heightAt(dist: number, elevationDeg: number): number {
  return VILLAGE_CAMERA.position[1] + dist * Math.tan(toRad(elevationDeg));
}

/**
 * 소원 id → 하늘 자리. 같은 id 는 늘 같은 자리(가로 위치·각도 비율이 고정 — 화면 비율이 바뀌면 높이만 비례해서 바뀜).
 * topEdgeDeg: 등불을 띄울 수 있는 맨 위 줄이 수평선에서 몇 도 위인지 — 위쪽 버튼 줄 바로 밑 (camera.elevationBelowTopDeg)
 */
export function skySlot(id: number, topEdgeDeg: number): SkySlot {
  const a = SKY_LANTERN_AREA;
  const angle = hash01(id, 1) * Math.PI * 2;
  // 반지름은 제곱근 분포 → 넓이 기준으로 고르게
  const r = a.minRadius + Math.sqrt(hash01(id, 2)) * (a.maxRadius - a.minRadius);
  let x = a.center[0] + Math.cos(angle) * r;
  let z = a.center[1] + Math.sin(angle) * r * 0.7;
  // 보신각 바로 위면 보신각 앞(카메라 쪽)으로 옮김 — 지붕에 박히거나 지붕 뒤로 숨지 않게
  // 보신각 위에 걸리면 축대 옆 바깥으로 흩어서 옮김 (예전엔 모두 보신각 앞 한 줄로 몰았다)
  if (overBellPavilion(x, z)) {
    const side = x >= BELL_PLACE.center[0] ? 1 : -1;
    x = BELL_PLACE.center[0] + side * (BELL_TERRACE.halfWidth + 1 + hash01(id, 5) * 4);
  }
  // 돌 광장(처음 서는 곳) 바로 위 하늘은 비움 — 머리 위라 잘 안 보여서, 둘레(PLAZA_CLEAR ~ +3m)로 밀어냄
  const px = x - PLAZA.center[0];
  const pz = z - PLAZA.center[1];
  const pd = Math.hypot(px, pz);
  if (pd < PLAZA_CLEAR) {
    const ang = pd > 0.01 ? Math.atan2(pz, px) : hash01(id, 6) * Math.PI * 2;
    const r2 = PLAZA_CLEAR + hash01(id, 7) * 3;
    x = PLAZA.center[0] + Math.cos(ang) * r2;
    z = PLAZA.center[1] + Math.sin(ang) * r2;
  }
  const dist = Math.hypot(x - VILLAGE_CAMERA.position[0], z - VILLAGE_CAMERA.position[2]);
  const elev = a.minElevationDeg + hash01(id, 3) * (maxElevationDeg(topEdgeDeg) - a.minElevationDeg);
  const y = Math.max(a.minHeight, heightAt(dist, elev));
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
