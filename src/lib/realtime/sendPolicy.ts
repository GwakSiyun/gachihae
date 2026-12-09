// 내 위치를 보낼지 말지 정하는 규칙 — 순수 함수 (테스트 대상).
// Ably 무료 한도 때문에 평소엔 1초에 한 번만 보내는데, 그러면 방향을 꺾는 순간이 상대에게 전달되지 않아 길이 각져 보이고 버벅인다.
// → 방향이 크게 바뀔 때만 1초를 기다리지 않고 바로 한 번 더 보낸다 (걷다 꺾는 때만이라 전체 메시지는 조금만 늘어남).

/**
 * 사람이 적을 땐 부드럽게(0.2초마다), 많아질수록 느리게 — Ably 무료 한도(시간당 25만 개·채널 발행 50개/초)를 넘지 않게.
 * 보낸 메시지 1개는 방 안 모두에게 한 번씩 더 세어지므로 전체 메시지 ≈ 사람 수² × 초당 전송 수.
 * 그래서 초당 전송 수 = 예산 ÷ 사람 수² 로 정한다. (모두가 항상 걷는 건 아니라 예산은 시간당 한도 평균보다 넉넉히)
 */
export const MESSAGE_BUDGET_PER_SEC = 150;
export const MIN_SEND_INTERVAL_MS = 200;
export const MAX_SEND_INTERVAL_MS = 2000;

/** 방에 사람이 playerCount 명(나 포함)일 때 움직이는 중 전송 간격(ms) */
export function sendIntervalFor(playerCount: number): number {
  const n = Math.max(1, playerCount);
  const interval = ((n * n) / MESSAGE_BUDGET_PER_SEC) * 1000;
  return Math.round(Math.min(MAX_SEND_INTERVAL_MS, Math.max(MIN_SEND_INTERVAL_MS, interval)));
}

/** 받은 위치를 이만큼(ms) 늦게 그려야 위치 사이를 이어 그릴 수 있음 — 보내는 간격 + 여유 */
export function interpDelayFor(playerCount: number): number {
  return Math.round(Math.max(450, sendIntervalFor(playerCount) * 1.5 + 150));
}
/** 가만히 있을 때 전송 간격(ms) */
export const HEARTBEAT_MS = 15000;
/** 방향을 꺾어서 앞당겨 보낼 때도 이 간격(ms)보다 자주는 안 보냄 */
export const TURN_SEND_MIN_MS = 250;
/** 이만큼(라디안, 약 20°) 이상 꺾였으면 꺾은 것 */
export const TURN_ANGLE = 0.35;
/** 이만큼(m) 안 움직였으면 가만히 있는 것 */
export const MOVE_EPSILON = 0.05;

export interface SentPose {
  x: number;
  z: number;
  f: number;
  /** 보낸 시각(ms) — 아직 한 번도 안 보냈으면 NaN */
  at: number;
}

export interface CurrentPose {
  x: number;
  z: number;
  f: number;
}

function angleDelta(a: number, b: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function shouldSendPose(last: SentPose, cur: CurrentPose, now: number, sendIntervalMs: number): boolean {
  if (Number.isNaN(last.at)) return true; // 처음
  const since = now - last.at;
  const moved = Math.hypot(cur.x - last.x, cur.z - last.z) > MOVE_EPSILON;
  const turned = Math.abs(angleDelta(last.f, cur.f)) > TURN_ANGLE;
  if (!moved && !turned) return since >= HEARTBEAT_MS;
  if (since >= sendIntervalMs) return true;
  // 걷는 중에 방향이 크게 바뀌면 기다리지 않고 바로 (단, 너무 자주는 안 보냄)
  return moved && turned && since >= TURN_SEND_MIN_MS;
}
