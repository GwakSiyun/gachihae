// 강·다리 배치 — 순수 데이터·함수 (테스트 대상)
// 왼쪽 뒤 산에서 내려온 강이 돌 광장과 보신각 사이를 가로지르고, 소원등 광장 앞(카메라 쪽)을 돌아 오른쪽 언덕으로 빠진다.
// 돌 광장 → 보신각 돌길에는 붉은 아치 다리, 돌 광장 → 소원등 광장 돌길에는 낮은 돌다리.
import { PLAZA } from "./ground";
import { BELL_PLACE, bellTerraceStairsBottom, deckPath, type PathSegment, type Vec2 } from "./places";

/** 강 가운데 선의 조절점 (왼쪽 뒤 언덕 → 보신각 앞 → 소원등 광장 앞 → 오른쪽 언덕). 양 끝은 마을 밖 눈 언덕 속으로 들어감.
 *  실제 강은 이 점들을 부드러운 곡선(Catmull-Rom)으로 이은 RIVER_CURVE — 예전엔 직선으로 이어 꺾인 데가 각져 보였다 */
export const RIVER_PATH: readonly Vec2[] = [
  [-36, -30],
  [-24, -19],
  [-12, -10],
  [-2.5, -7.4],
  [3, -6.6],
  [5.85, -3.4],
  [9.5, -1.2],
  [16, -2],
  [30, -5],
];
/** 조절점 사이를 Catmull-Rom 곡선으로 잘게 나눔 (양 끝은 끝점을 한 번 더 써서 곡선이 끝점을 지나게) */
export function smoothPath(points: readonly Vec2[], samplesPerSegment: number): Vec2[] {
  const out: Vec2[] = [];
  const n = points.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(n - 1, i + 2)];
    if (!p0 || !p1 || !p2 || !p3) continue;
    for (let k = 0; k < samplesPerSegment; k++) {
      const t = k / samplesPerSegment;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number): number =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  const last = points[n - 1];
  if (last) out.push(last);
  return out;
}

/** 실제 강 가운데 선 — 부드러운 곡선 (모델·거리 계산 모두 이걸 씀) */
export const RIVER_CURVE: readonly Vec2[] = smoothPath(RIVER_PATH, 10);

export const RIVER_WIDTH = 3;
/** 강가 돌 테두리 폭 (물 양옆) */
export const RIVER_BANK = 0.35;

function distanceToSegment(px: number, pz: number, a: Vec2, b: Vec2): number {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - (a[0] + t * dx), pz - (a[1] + t * dz));
}

/** 점에서 강 가운데 선까지 거리 */
export function distanceToRiver(x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i < RIVER_CURVE.length - 1; i++) {
    const a = RIVER_CURVE[i];
    const b = RIVER_CURVE[i + 1];
    if (a && b) best = Math.min(best, distanceToSegment(x, z, a, b));
  }
  return best;
}

/** 강이 x 를 지나는 z (가운데 선 기준). 강 범위 밖이면 null */
export function riverZAt(x: number): number | null {
  for (let i = 0; i < RIVER_CURVE.length - 1; i++) {
    const a = RIVER_CURVE[i];
    const b = RIVER_CURVE[i + 1];
    if (!a || !b) continue;
    if ((x - a[0]) * (x - b[0]) <= 0 && a[0] !== b[0]) {
      const t = (x - a[0]) / (b[0] - a[0]);
      return a[1] + (b[1] - a[1]) * t;
    }
  }
  return null;
}

/** 다리 — 돌 광장→보신각 돌길(x = 보신각 중심 x)이 강을 건너는 곳. z 방향으로 놓임 */
export interface Bridge {
  center: Vec2;
  /** 다리 전체 길이 (강 폭 + 양쪽 걸침) */
  length: number;
  width: number;
}

export function bridge(): Bridge {
  const x = BELL_PLACE.center[0];
  const z = riverZAt(x);
  if (z === null) throw new Error("돌길이 강을 지나지 않아요");
  return { center: [x, z], length: RIVER_WIDTH + RIVER_BANK * 2 + 1.6, width: 2.4 };
}

function segmentZ(x: number, zStart: number, zEnd: number): PathSegment {
  return { center: [x, (zStart + zEnd) / 2], rotationY: 0, length: Math.abs(zStart - zEnd) };
}

/** 돌 광장 → 보신각 돌길을 다리 앞뒤 두 토막으로 (물 위로 돌길이 지나가지 않게) */
export function bellPathAroundBridge(): [PathSegment, PathSegment] {
  const b = bridge();
  const x = b.center[0];
  const plazaEdge = PLAZA.center[1] - PLAZA.radius;
  const stairsBottom = BELL_PLACE.center[1] + bellTerraceStairsBottom();
  const bridgeNear = b.center[1] + b.length / 2;
  const bridgeFar = b.center[1] - b.length / 2;
  return [segmentZ(x, plazaEdge, bridgeNear), segmentZ(x, bridgeFar, stairsBottom)];
}

/** 다리 아치 높이 — 가운데가 가장 높고 양 끝은 바닥 (t: -1 ~ 1) */
export function bridgeArchY(t: number, peak: number): number {
  return peak * (1 - t * t);
}

/** 돌길 한 토막의 시작·끝 점 */
export function segmentEnds(p: PathSegment): [Vec2, Vec2] {
  const dx = Math.sin(p.rotationY) * (p.length / 2);
  const dz = Math.cos(p.rotationY) * (p.length / 2);
  return [
    [p.center[0] - dx, p.center[1] - dz],
    [p.center[0] + dx, p.center[1] + dz],
  ];
}

/** 소원등 광장 돌길 위 강을 건너는 낮은 돌다리 — 가운데·방향·길이 */
export function deckStoneBridge(): PathSegment {
  const path = deckPath();
  const [start, end] = segmentEnds(path);
  // 돌길 위에서 강 가운데 선과 가장 가까운 점 = 건너는 곳
  let best = { t: 0, d: Infinity };
  for (let i = 0; i <= 400; i++) {
    const t = i / 400;
    const d = distanceToRiver(start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t);
    if (d < best.d) best = { t, d };
  }
  const cx = start[0] + (end[0] - start[0]) * best.t;
  const cz = start[1] + (end[1] - start[1]) * best.t;
  return { center: [cx, cz], rotationY: path.rotationY, length: RIVER_WIDTH + RIVER_BANK * 2 + 0.2 };
}

/** 돌 광장 → 소원등 광장 돌길을 돌다리 앞뒤 두 토막으로 */
export function deckPathAroundStream(): [PathSegment, PathSegment] {
  const path = deckPath();
  const [start, end] = segmentEnds(path);
  const b = deckStoneBridge();
  const [bStart, bEnd] = segmentEnds(b);
  const piece = (a: Vec2, c: Vec2): PathSegment => ({
    center: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2],
    rotationY: path.rotationY,
    length: Math.hypot(c[0] - a[0], c[1] - a[1]),
  });
  return [piece(start, bStart), piece(bEnd, end)];
}
