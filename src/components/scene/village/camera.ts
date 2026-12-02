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

/** 마을 고정 카메라 (v1) — 위치·바라보는 곳. 하늘 등불 높이 계산도 이 값을 쓴다 */
export const VILLAGE_CAMERA = {
  position: [0, 8.5, 13] as const,
  target: [0, 1, -7] as const,
};

/** 카메라가 아래로 숙인 각도(도) */
export function cameraPitchDeg(): number {
  const [, py, pz] = VILLAGE_CAMERA.position;
  const [, ty, tz] = VILLAGE_CAMERA.target;
  return toDeg(Math.atan2(py - ty, pz - tz));
}

/** 화면 맨 위 가장자리가 수평선에서 몇 도 위인지 (세로 화각 기준) */
export function topEdgeElevationDeg(verticalFovDeg: number): number {
  return verticalFovDeg / 2 - cameraPitchDeg();
}

/**
 * 화면 맨 위에서 offsetPx 아래 줄이 수평선에서 몇 도 위인지 (화면 가운데 세로줄 기준, 원근 반영).
 * offsetPx 0 이면 topEdgeElevationDeg 와 같다. 위쪽 버튼 줄 밑으로만 등불을 띄울 때 쓴다.
 */
export function elevationBelowTopDeg(verticalFovDeg: number, viewportHeightPx: number, offsetPx: number): number {
  const h = Math.max(1, viewportHeightPx);
  const ndc = 1 - (2 * Math.min(Math.max(offsetPx, 0), h)) / h;
  return toDeg(Math.atan(Math.tan(toRad(verticalFovDeg / 2)) * ndc)) - cameraPitchDeg();
}
