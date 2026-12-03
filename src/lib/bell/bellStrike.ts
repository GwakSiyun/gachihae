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
