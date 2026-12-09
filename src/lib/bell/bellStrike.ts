// 보신각 종 치기 — 당목(통나무)·종 움직임 계산. 순수 함수 (테스트 대상)
// 누르면 당목이 짧게 종을 치고(HIT_SECONDS), 반동으로 뒤로 흔들렸다 줄어들며 제자리로. 종도 맞은 뒤 살짝 흔들리다 멈춤.

/** 종 치는 간격 (초) — 버튼 쿨타임 */
export const BELL_COOLDOWN_SECONDS = 2;
/** 당목이 종에 닿는 시각 (누른 뒤 초) */
export const HIT_SECONDS = 0.12;
/** 움직임이 다 멈추는 시각 */
export const SETTLE_SECONDS = 3;

export interface StrikePose {
  /** 당목 흔들림 각도 (라디안, + 가 종 쪽) — 줄 매단 곳을 축으로 */
  log: number;
  /** 종 흔들림 각도 (라디안) */
  bell: number;
}

const REST: StrikePose = { log: 0, bell: 0 };

/** elapsed: 누른 뒤 지난 초 (누르기 전이면 음수) */
export function strikePose(elapsed: number): StrikePose {
  if (elapsed < 0 || elapsed > SETTLE_SECONDS) return REST;
  if (elapsed <= HIT_SECONDS) {
    // 종 쪽으로 빠르게 밀려 닿음 (0 → 0.06)
    const t = elapsed / HIT_SECONDS;
    return { log: 0.06 * t * t, bell: 0 };
  }
  const after = elapsed - HIT_SECONDS;
  const decay = Math.exp(-after * 1.6);
  // 반동: 뒤로 크게 튕겼다 앞뒤로 줄어들며 제자리 (처음엔 뒤로, 그래서 -sin)
  const log = 0.06 * Math.cos(Math.PI * Math.min(1, after / 0.08)) * (after < 0.08 ? 1 : 0) - 0.32 * Math.sin(after * 3.4) * decay * (after >= 0.08 ? 1 : 0);
  const bell = 0.035 * Math.sin(after * 6.5) * Math.exp(-after * 1.2);
  return { log, bell };
}

/** 쿨타임 남은 초 (0 이면 칠 수 있음) */
export function cooldownLeft(lastStrikeMs: number | null, nowMs: number): number {
  if (lastStrikeMs === null) return 0;
  return Math.max(0, BELL_COOLDOWN_SECONDS - (nowMs - lastStrikeMs) / 1000);
}

// 종 치기 알림 (화면 버튼 → 3D 종)
const EVENT = "gachihae:bell-strike";

export function emitBellStrike(): void {
  window.dispatchEvent(new Event(EVENT));
}

export function onBellStrike(handler: () => void): () => void {
  window.addEventListener(EVENT, handler);
  return (): void => window.removeEventListener(EVENT, handler);
}

// 다른 사람이 친 종 — 가까울수록 크게, 멀수록 작게 (소리 폭주 방지: 너무 자주 오면 건너뜀)
/** 이 거리(m) 안이면 최대 음량 */
export const BELL_FULL_VOLUME_RADIUS = 14;
/** 이 거리(m) 밖이면 최소 음량 */
export const BELL_FAR_RADIUS = 90;
export const BELL_MIN_VOLUME = 0.12;
export const BELL_MAX_VOLUME = 0.85;
/** 남이 친 소리를 이 간격(ms)보다 자주 내지 않음 — 자정에 다 같이 쳐도 소리가 뭉개지지 않게 */
export const REMOTE_BELL_SOUND_MIN_MS = 800;

/** 종과 내 거리(m)에 따른 음량 (0~1) */
export function bellVolumeFor(distance: number): number {
  if (!Number.isFinite(distance) || distance >= BELL_FAR_RADIUS) return BELL_MIN_VOLUME;
  if (distance <= BELL_FULL_VOLUME_RADIUS) return BELL_MAX_VOLUME;
  const t = (distance - BELL_FULL_VOLUME_RADIUS) / (BELL_FAR_RADIUS - BELL_FULL_VOLUME_RADIUS);
  return BELL_MAX_VOLUME + (BELL_MIN_VOLUME - BELL_MAX_VOLUME) * t;
}

/** 남이 친 소리를 지금 낼지 (직전에 낸 시각 기준) */
export function shouldPlayRemoteBell(lastSoundAt: number | null, now: number): boolean {
  return lastSoundAt === null || now - lastSoundAt >= REMOTE_BELL_SOUND_MIN_MS;
}

// 내가 종을 쳤을 때 다른 사람에게 알리는 함수 (실시간 연결이 켜지면 등록, emoteState 와 같은 방식)
let bellSender: (() => void) | null = null;

export function setBellSender(fn: (() => void) | null): void {
  bellSender = fn;
}

/** 내가 친 걸 다른 사람에게 알림 (연결이 없으면 아무 일 없음) */
export function sendBellStrike(): void {
  bellSender?.();
}
