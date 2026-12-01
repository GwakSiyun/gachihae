// 범종 옆모습(반지름, 높이) 계산 — 순수 함수 (테스트 대상)
// 옛 보신각 동종 사진 기준: 평평한 정수리 → 크게 둥근 어깨(타원 1/4) → 옆면은 바깥으로 "볼록"하게 휘며 아래로 넓어짐 → 입은 살짝 오므림
// 예전 버전은 옆면 점들이 거의 한 직선 위에 있어서 볼록해 보이지 않았다 → 직선 + 사인 곡선 불룩함을 더해 확실히 휘게 함

export interface BellShape {
  height: number;
  /** 정수리 평평한 부분 반지름 */
  topRadius: number;
  /** 어깨 끝(옆면 시작) 반지름과 높이 */
  shoulderRadius: number;
  shoulderY: number;
  /** 입 바로 위(가장 넓은 곳 근처) 반지름 */
  bottomRadius: number;
  /** 옆면이 직선보다 바깥으로 불룩한 정도 */
  bulge: number;
  /** 입 오므림 */
  lipIn: number;
}

export const BELL_SHAPE: BellShape = {
  height: 2.35,
  topRadius: 0.42,
  shoulderRadius: 0.82,
  shoulderY: 1.95,
  bottomRadius: 0.97,
  bulge: 0.09,
  lipIn: 0.04,
};

/** 옆면 높이 y(어깨~입) 의 반지름 — 직선 + 볼록함 */
export function sideRadius(y: number, shape: BellShape = BELL_SHAPE): number {
  const t = Math.min(1, Math.max(0, (shape.shoulderY - y) / shape.shoulderY)); // 0 = 어깨, 1 = 입
  const linear = shape.shoulderRadius + (shape.bottomRadius - shape.shoulderRadius) * t;
  return linear + shape.bulge * Math.sin(Math.PI * t);
}

/** 위(정수리 가운데)에서 아래(입)까지 점 목록 — LatheGeometry 용 */
export function bellProfile(shape: BellShape = BELL_SHAPE): [number, number][] {
  const points: [number, number][] = [[0, shape.height]];
  // 어깨: 정수리 끝(topRadius, height)에서 어깨 끝(shoulderRadius, shoulderY)까지 타원 1/4
  const rx = shape.shoulderRadius - shape.topRadius;
  const ry = shape.height - shape.shoulderY;
  const SHOULDER_STEPS = 8;
  for (let i = 0; i <= SHOULDER_STEPS; i++) {
    const a = (i / SHOULDER_STEPS) * (Math.PI / 2);
    points.push([shape.topRadius + rx * Math.sin(a), shape.shoulderY + ry * Math.cos(a)]);
  }
  // 옆면: 볼록한 곡선
  const SIDE_STEPS = 14;
  for (let i = 1; i <= SIDE_STEPS; i++) {
    const y = shape.shoulderY * (1 - i / SIDE_STEPS) + 0.06 * (i / SIDE_STEPS);
    points.push([sideRadius(y, shape), y]);
  }
  // 입: 살짝 안으로
  const last = points[points.length - 1];
  points.push([(last?.[0] ?? shape.bottomRadius) - shape.lipIn, 0]);
  return points;
}
