// 3인칭 따라가는 카메라 · 이동 방향 — 순수 함수 (테스트 대상)
// yaw: 캐릭터 둘레 좌우 각도 (0 = 캐릭터 뒤쪽 +z 에서 북쪽(-z, 보신각)을 봄)
// pitch: 위아래 각도 (+ 는 위에서 내려다봄, - 는 아래에서 올려다봄 → 하늘 등불 보기)

export const FOLLOW = {
  /** 캐릭터에서 카메라까지 거리 (m) */
  distance: 6.2,
  /** 카메라가 바라보는 높이 (캐릭터 발에서 위로, m) */
  lookHeight: 1.35,
  /** 처음 각도 — 살짝 위에서 비스듬히 */
  startYaw: 0,
  startPitch: 0.42,
  /** 위아래 각도 범위 — 아래로는 하늘을 올려다볼 만큼, 위로는 너무 머리 위로 넘어가지 않게 */
  minPitch: -0.45,
  maxPitch: 1.1,
  /** 화면을 1px 끌 때 도는 각도 (라디안) */
  yawPerPx: 0.006,
  pitchPerPx: 0.005,
  /** 카메라가 땅보다 이만큼은 위에 */
  minHeightAboveGround: 0.35,
} as const;

/** 걷는 빠르기 (m/초) */
export const WALK_SPEED = 3.6;
/** 몸을 돌리는 빠르기 (라디안/초) */
export const TURN_SPEED = 10;

export function clampPitch(pitch: number): number {
  return Math.min(FOLLOW.maxPitch, Math.max(FOLLOW.minPitch, pitch));
}

/** 바라보는 점(target) 둘레 yaw·pitch·distance 위치 — 땅(groundY) 아래로 내려가지 않게 */
export function orbitPosition(
  target: readonly [number, number, number],
  yaw: number,
  pitch: number,
  distance: number,
  groundY: number,
): [number, number, number] {
  const flat = Math.cos(pitch) * distance;
  const y = Math.max(groundY + FOLLOW.minHeightAboveGround, target[1] + Math.sin(pitch) * distance);
  return [target[0] + Math.sin(yaw) * flat, y, target[2] + Math.cos(yaw) * flat];
}

/**
 * 입력(x: 오른쪽 +, y: 앞 +, 길이 0~1) → 땅 위 이동 방향 (카메라가 보는 쪽이 앞).
 * 길이가 1 넘으면 1로 (대각선이 더 빠르지 않게)
 */
export function moveVector(inputX: number, inputY: number, yaw: number): { dx: number; dz: number; amount: number } {
  const len = Math.hypot(inputX, inputY);
  if (len < 1e-3) return { dx: 0, dz: 0, amount: 0 };
  const k = len > 1 ? 1 / len : 1;
  const x = inputX * k;
  const y = inputY * k;
  // 앞 = 카메라 → 캐릭터 방향 (-sin yaw, -cos yaw), 오른쪽 = (cos yaw, -sin yaw)
  const dx = -Math.sin(yaw) * y + Math.cos(yaw) * x;
  const dz = -Math.cos(yaw) * y - Math.sin(yaw) * x;
  return { dx, dz, amount: Math.min(1, len) };
}

/** 지금 각도에서 목표 각도로 가장 짧은 쪽으로 maxStep 만큼만 */
export function turnToward(current: number, target: number, maxStep: number): number {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  if (Math.abs(diff) <= maxStep) return target;
  return current + Math.sign(diff) * maxStep;
}

/** 누른 키 → 입력 (WASD · 방향키) */
export function keyboardVector(keys: ReadonlySet<string>): { x: number; y: number } {
  const on = (...codes: string[]): boolean => codes.some((c) => keys.has(c));
  return {
    x: (on("KeyD", "ArrowRight") ? 1 : 0) - (on("KeyA", "ArrowLeft") ? 1 : 0),
    y: (on("KeyW", "ArrowUp") ? 1 : 0) - (on("KeyS", "ArrowDown") ? 1 : 0),
  };
}
