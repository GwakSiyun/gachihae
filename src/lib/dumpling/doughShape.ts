// 만두 반죽 모양 — 순수 함수 (테스트 대상). 처음엔 울퉁불퉁 반죽 덩어리, 다 밀면 매끈한 동그란 만두피.
// 모양은 가운데에서 각도마다 반지름을 정해 닫힌 곡선으로 만든다. SVG 좌표(가운데 0,0) 기준.

/** 밀기 전 반죽 덩어리 반지름 (각도 radian) — 약간 찌그러진 타원 느낌 */
export function lumpRadius(angle: number): number {
  return 58 + 9 * Math.sin(3 * angle + 1) + 6 * Math.sin(5 * angle + 2) + 4 * Math.cos(2 * angle);
}

/** 밀어서 편 만두피 반지름 (어느 방향이나 같음) */
export const FLAT_RADIUS = 118;

/** 점 개수 */
const POINTS = 56;

/** 반죽 윤곽선 점들. flat: 0 = 덩어리, 1 = 다 펴진 동그란 피 */
export function doughPoints(flat: number): [number, number][] {
  const t = Math.min(1, Math.max(0, flat));
  const pts: [number, number][] = [];
  for (let i = 0; i < POINTS; i++) {
    const a = (i / POINTS) * Math.PI * 2;
    const r = lumpRadius(a) * (1 - t) + FLAT_RADIUS * t;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return pts;
}

/** SVG path — 이웃 점을 이은 부드러운 닫힌 곡선 (점 사이 중간점을 지나는 2차 곡선) */
export function doughPath(flat: number): string {
  const pts = doughPoints(flat);
  const mid = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const first = pts[0];
  const last = pts[pts.length - 1];
  if (!first || !last) return "";
  const start = mid(last, first);
  let d = `M ${start[0].toFixed(2)} ${start[1].toFixed(2)}`;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const next = pts[(i + 1) % pts.length];
    if (!p || !next) continue;
    const m = mid(p, next);
    d += ` Q ${p[0].toFixed(2)} ${p[1].toFixed(2)} ${m[0].toFixed(2)} ${m[1].toFixed(2)}`;
  }
  return `${d} Z`;
}
