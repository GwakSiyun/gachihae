// 만두 게임 게이지 — 순수 함수 (테스트 대상). 막대 위를 표시가 왔다 갔다 하고, 금빛 구간 안에서 누르면 성공.
// 못 맞추면 다시 하고, 다시 할 때마다 금빛 구간 자리가 바뀐다.

export interface GaugeZone {
  /** 금빛 구간 가운데 (0~1) */
  center: number;
  /** 금빛 구간 반폭 (0~0.5) */
  half: number;
}

/** 표시 위치(0~1) — 시간에 따라 0 → 1 → 0 으로 오감 (삼각파). periodMs 는 한 왕복 시간 */
export function gaugePosition(elapsedMs: number, periodMs: number): number {
  const phase = (((elapsedMs % periodMs) + periodMs) % periodMs) / periodMs; // 0 이상 1 미만
  return phase < 0.5 ? phase * 2 : (1 - phase) * 2;
}

/** 눌렀을 때 표시가 금빛 구간 안인지 */
export function judgeGauge(position: number, zone: GaugeZone): boolean {
  return Math.abs(position - zone.center) <= zone.half;
}

/** 새 금빛 구간 — 가장자리에 붙지 않게(구간이 막대 밖으로 안 나가게, 양끝 0.1 비움). rand: 0 이상 1 미만 */
export function randomZone(rand: () => number, half: number): GaugeZone {
  const min = 0.1 + half;
  const max = 0.9 - half;
  return { center: min + rand() * (max - min), half };
}
