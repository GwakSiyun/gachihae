// 내 위치를 보낼지 말지 정하는 규칙 — 순수 함수 (테스트 대상).
// Ably 무료 한도 때문에 평소엔 1초에 한 번만 보내는데, 그러면 방향을 꺾는 순간이 상대에게 전달되지 않아 길이 각져 보이고 버벅인다.
// → 방향이 크게 바뀔 때만 1초를 기다리지 않고 바로 한 번 더 보낸다 (걷다 꺾는 때만이라 전체 메시지는 조금만 늘어남).

/** 움직일 때 기본 전송 간격(ms) */
export const SEND_INTERVAL_MS = 1000;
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

export function shouldSendPose(last: SentPose, cur: CurrentPose, now: number): boolean {
  if (Number.isNaN(last.at)) return true; // 처음
  const since = now - last.at;
  const moved = Math.hypot(cur.x - last.x, cur.z - last.z) > MOVE_EPSILON;
  const turned = Math.abs(angleDelta(last.f, cur.f)) > TURN_ANGLE;
  if (!moved && !turned) return since >= HEARTBEAT_MS;
  if (since >= SEND_INTERVAL_MS) return true;
  // 걷는 중에 방향이 크게 바뀌면 기다리지 않고 바로 (단, 너무 자주는 안 보냄)
  return moved && turned && since >= TURN_SEND_MIN_MS;
}
