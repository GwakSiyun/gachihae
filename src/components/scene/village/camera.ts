// 화면 비율에 맞춘 카메라 세로 화각 — 순수 함수 (테스트 대상)
// three.js 화각은 세로 기준이라, 세로로 긴 폰에선 옆이 확 좁아진다 (마을 양옆 가게가 잘림).
// → 가로 화각을 최소 MIN_HORIZONTAL_FOV 로 맞추되, 너무 넓으면 왜곡되니 MAX 로 자른다.

const MIN_VERTICAL_FOV = 50;
const MAX_VERTICAL_FOV = 78;
const MIN_HORIZONTAL_FOV = 64;

const toRad = (deg: number): number => (deg * Math.PI) / 180;
const toDeg = (rad: number): number => (rad * 180) / Math.PI;

export function cameraFovFor(aspect: number): number {
  const safeAspect = Math.max(0.3, aspect);
  const neededVertical = toDeg(2 * Math.atan(Math.tan(toRad(MIN_HORIZONTAL_FOV / 2)) / safeAspect));
  return Math.min(MAX_VERTICAL_FOV, Math.max(MIN_VERTICAL_FOV, neededVertical));
}

/** 세로 화각 + 화면 비율 → 실제 가로 화각 (테스트·확인용) */
export function horizontalFov(verticalFov: number, aspect: number): number {
  return toDeg(2 * Math.atan(Math.tan(toRad(verticalFov / 2)) * aspect));
}
