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
  /** 확대·축소 범위 (캐릭터에서 카메라까지 거리, m) */
  minDistance: 2.5,
  maxDistance: 12,
  /** 마우스 휠 한 칸(deltaY 약 100)에 약 16% — 0.014 는 한 칸에 4배라 끝에서 끝으로 튀었다 */
  wheelZoom: 0.0015,
  /** 터치패드 두 손가락 핀치(브라우저가 Ctrl+휠, 작은 deltaY 로 보냄) — 값이 작아서 더 민감하게 */
  touchpadZoom: 0.014,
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
  const y = Math.max(
    groundY + FOLLOW.minHeightAboveGround,
    target[1] + Math.sin(pitch) * distance,
  );
  return [
    target[0] + Math.sin(yaw) * flat,
    y,
    target[2] + Math.cos(yaw) * flat,
  ];
}

/**
 * 입력(x: 오른쪽 +, y: 앞 +, 길이 0~1) → 땅 위 이동 방향 (카메라가 보는 쪽이 앞).
 * 길이가 1 넘으면 1로 (대각선이 더 빠르지 않게)
 */
export function moveVector(
  inputX: number,
  inputY: number,
  yaw: number,
): { dx: number; dz: number; amount: number } {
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
export function turnToward(
  current: number,
  target: number,
  maxStep: number,
): number {
  const diff = Math.atan2(
    Math.sin(target - current),
    Math.cos(target - current),
  );
  if (Math.abs(diff) <= maxStep) return target;
  return current + Math.sign(diff) * maxStep;
}

/** 누른 키 → 입력 (WASD · 방향키) */
export function keyboardVector(keys: ReadonlySet<string>): {
  x: number;
  y: number;
} {
  const on = (...codes: string[]): boolean => codes.some((c) => keys.has(c));
  return {
    x: (on("KeyD", "ArrowRight") ? 1 : 0) - (on("KeyA", "ArrowLeft") ? 1 : 0),
    y: (on("KeyW", "ArrowUp") ? 1 : 0) - (on("KeyS", "ArrowDown") ? 1 : 0),
  };
}

export function clampDistance(distance: number): number {
  return Math.min(FOLLOW.maxDistance, Math.max(FOLLOW.minDistance, distance));
}

/** 마우스 휠 → 새 거리 (아래로 굴리면 멀리, 위로 굴리면 가까이). 배율로 바꿔 가까울수록 섬세하게 */
export function zoomByWheel(distance: number, deltaY: number): number {
  return clampDistance(distance * Math.exp(deltaY * FOLLOW.wheelZoom));
}

/** 터치패드 두 손가락 핀치 → 새 거리 (Ctrl+휠 이벤트, 벌리면 가까이) */
export function zoomByTouchpad(distance: number, delta: number): number {
  return clampDistance(distance * Math.exp(delta * FOLLOW.touchpadZoom));
}

/** 두 손가락 → 새 거리 (벌리면 가까이: 손가락 사이가 2배 넓어지면 거리 절반) */
export function zoomByPinch(
  distance: number,
  previousGap: number,
  gap: number,
): number {
  if (previousGap <= 0 || gap <= 0) return distance;
  return clampDistance(distance * (previousGap / gap));
}

/** 가려졌을 때 카메라가 가장 가까이 올 수 있는 거리 (m) — 이보다 붙으면 캐릭터 머리만 가득 참 */
export const OCCLUDED_MIN_DISTANCE = 0.9;
/** 가리는 것에서 이만큼(m) 앞에 카메라를 둠 */
const OCCLUDER_GAP = 0.3;

/**
 * 가림이 있을 때 카메라 거리. hits: 캐릭터(머리·몸통)에서 카메라 쪽으로 쏜 선이 처음 부딪힌 거리 (안 부딪히면 null).
 * 머리와 몸통이 모두 막혔을 때만 당긴다 — 난간 기둥·등 줄처럼 가는 것 하나에 화면이 들썩이지 않게.
 */
export function occludedDistance(wanted: number, hits: readonly (number | null)[]): number {
  let nearest = wanted;
  for (const hit of hits) {
    if (hit === null || hit >= wanted) return wanted;
    nearest = Math.min(nearest, hit);
  }
  if (hits.length === 0) return wanted;
  return Math.min(wanted, Math.max(OCCLUDED_MIN_DISTANCE, nearest - OCCLUDER_GAP));
}

/** 거리를 목표 쪽으로 — 가려지면 빨리 당기고, 트이면 천천히 돌아감 */
export function easeDistance(current: number, goal: number, dt: number): number {
  const rate = goal < current ? 14 : 4;
  return current + (goal - current) * (1 - Math.exp(-rate * dt));
}
