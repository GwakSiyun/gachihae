// 저고리 몸통 모양 + V자 깃(동정) 띠 — 순수 함수 (테스트 대상)
// 몸통은 옆모습 [반지름, 높이] 목록을 세로축으로 돌린 회전체. 깃 띠는 그 곡면 위를 따라 휘어지게 계산한다.
// (직선으로 그으면 둥근 몸에서 삐져나와 떠 보였음)

export type ProfilePoint = readonly [radius: number, y: number];

/** 아래에서 위로. 어깨는 둥글게 목 쪽으로 좁아짐 (남자는 엉덩이까지 길게, 여자는 가슴까지 짧게) */
export const MALE_TOP: readonly ProfilePoint[] = [
  [0, 0],
  [0.19, 0],
  [0.203, 0.05],
  [0.205, 0.21],
  [0.19, 0.28],
  [0.15, 0.335],
  [0.085, 0.362],
  [0, 0.37],
];
export const FEMALE_TOP: readonly ProfilePoint[] = [
  [0, 0],
  [0.158, 0],
  [0.17, 0.05],
  [0.162, 0.1],
  [0.128, 0.148],
  [0.075, 0.174],
  [0, 0.18],
];

/** 몸통 높이(회전체 기준 y)에서의 반지름 — 옆모습 점 사이를 직선으로 이어 계산 (축 위 끝점은 제외) */
export function radiusAt(profile: readonly ProfilePoint[], y: number): number {
  const side = profile.filter(([r]) => r > 0);
  if (side.length === 0) return 0;
  const first = side[0];
  const last = side[side.length - 1];
  if (y <= first[1]) return first[0];
  if (y >= last[1]) return last[0];
  for (let i = 0; i < side.length - 1; i += 1) {
    const [r0, y0] = side[i];
    const [r1, y1] = side[i + 1];
    if (y >= y0 && y <= y1) {
      const t = y1 === y0 ? 0 : (y - y0) / (y1 - y0);
      return r0 + (r1 - r0) * t;
    }
  }
  return last[0];
}

/** 몸통 앞쪽 (x, 높이) 지점을 그 높이의 겉면(+lift) 위 점으로 */
function onSurface(profile: readonly ProfilePoint[], x: number, y: number, lift: number): [number, number, number] {
  const r = radiusAt(profile, y) + lift;
  return [x, y, Math.sqrt(Math.max(0, r * r - x * x))];
}

export interface BandMesh {
  /** x,y,z 를 차례로 */
  positions: number[];
  /** 삼각형 꼭짓점 번호 */
  indices: number[];
}

/**
 * 몸통 겉면을 따라가는 납작한 띠 — from·to 는 몸통 앞쪽의 [x, 높이](회전체 기준 y).
 * 각 점의 z 는 그 높이의 반지름에 맞춰 겉면 위(lift 만큼 띄움)에 놓고, 폭은 겉면을 따라 좌우로 벌린다.
 */
export function surfaceBand(
  profile: readonly ProfilePoint[],
  from: readonly [number, number],
  to: readonly [number, number],
  width: number,
  lift: number,
  segments: number = 10,
): BandMesh {
  const n = Math.max(1, Math.floor(segments));
  const center: [number, number, number][] = [];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    const x = from[0] + (to[0] - from[0]) * t;
    const y = from[1] + (to[1] - from[1]) * t;
    center.push(onSurface(profile, x, y, lift));
  }

  const positions: number[] = [];
  for (let i = 0; i <= n; i += 1) {
    const [x, y, z] = center[i];
    const prev = center[Math.max(0, i - 1)];
    const next = center[Math.min(n, i + 1)];
    // 진행 방향(tangent)과 겉면 바깥 방향(normal, 세로축에서 수평으로)의 외적 = 띠 폭 방향
    const tx = next[0] - prev[0];
    const ty = next[1] - prev[1];
    const tz = next[2] - prev[2];
    const nl = Math.hypot(x, z) || 1;
    const nx = x / nl;
    const nz = z / nl;
    let sx = ty * nz;
    let sy = tz * nx - tx * nz;
    let sz = -ty * nx;
    const sl = Math.hypot(sx, sy, sz) || 1;
    sx = (sx / sl) * (width / 2);
    sy = (sy / sl) * (width / 2);
    sz = (sz / sl) * (width / 2);
    // 벌린 두 꼭짓점은 높이가 달라질 수 있어(어깨처럼 반지름이 빨리 변하는 곳) 그 높이의 겉면으로 다시 붙인다
    positions.push(...onSurface(profile, x + sx, y + sy, lift), ...onSurface(profile, x - sx, y - sy, lift));
  }

  const indices: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  return { positions, indices };
}

/**
 * V자 깃 — 목둘레에서 두 띠가 내려와 가슴에서 겹침. 한 띠(보는 쪽 오른쪽에서 출발)는 고름 매듭 쪽까지 이어짐.
 * 좌표는 회전체 기준 높이(몸통 아래 끝이 0). 윗끝은 턱에 살짝 가려짐 (사용자 확인한 모양, 2026-12-02)
 */
export const COLLAR_V = {
  male: {
    over: { from: [0.072, 0.345], to: [-0.045, 0.235] },
    under: { from: [-0.072, 0.345], to: [0.004, 0.28] },
  },
  female: {
    over: { from: [0.066, 0.156], to: [-0.045, 0.06] },
    under: { from: [-0.066, 0.156], to: [0.004, 0.1] },
  },
} as const;

/**
 * 깃 띠 — 넓은 색 깃(giWidth, 치마·바지 색) 위에 좁은 흰 동정(dongjeongWidth).
 * 흰 저고리면 흰 동정만으로는 V자가 안 보여서 색 깃을 밑에 깐다. lift: 겉면에서 띄우는 높이 (m)
 */
export const COLLAR_BAND = { giWidth: 0.04, dongjeongWidth: 0.017, lift: 0.003 } as const;
