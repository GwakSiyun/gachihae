// 화질 자동 조정 규칙 — 순수 함수 (테스트 대상)
// 예전엔 CPU 코어 수(navigator.hardwareConcurrency ≤ 4)로 저사양을 판별했는데,
// 아이폰 Safari가 실제(6코어)보다 작은 값을 알려 줘서 멀쩡한 아이폰을 저사양으로 오판했다 (2026-11-30 실측).
// → 기기 정보 추측 대신, 실제로 그려 보고 느린 기기만 해상도를 낮춘다.

/** 처음엔 이 픽셀 비율로 시작 (기기 값이 더 낮으면 기기 값) */
export const START_DPR = 1.5;
/** 느릴 때 내려가는 픽셀 비율 */
export const LOW_DPR = 1;
/** 첫 몇 초는 로딩·컴파일로 원래 끊기므로 측정에서 뺀다 */
export const WARMUP_SECONDS = 2;
/** 이만큼 평균을 낸 뒤 한 번만 판단 */
export const MEASURE_SECONDS = 4;
/** 평균 FPS가 이보다 낮으면 해상도를 낮춘다 */
export const MIN_SMOOTH_FPS = 40;

export function startDpr(deviceDpr: number): number {
  return Math.min(deviceDpr, START_DPR);
}

/** 측정한 평균 FPS로 다음 픽셀 비율을 정한다. 이미 낮으면 그대로 */
export function nextDpr(averageFps: number, currentDpr: number): number {
  if (averageFps >= MIN_SMOOTH_FPS) return currentDpr;
  return Math.min(currentDpr, LOW_DPR);
}
