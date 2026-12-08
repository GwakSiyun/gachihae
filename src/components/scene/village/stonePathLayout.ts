// 돌길 — 납작한 판 대신 "크기·모양이 제각각인 돌을 맞춰 깔아 만든 길"(판석 포장). 돌 하나하나의 모양을 정한다. 순수 함수 (테스트 대상)
// 길 한 토막(폭 width × 길이 length)에 흩뜨린 점을 찍고, 점마다 "자기가 가장 가까운 땅"을 돌 하나로 삼는다(보로노이).
// 점을 몇 개 빼서 큰 돌을 섞고, 돌마다 가장자리를 안쪽으로 깎아 돌 사이 틈을 낸다. 같은 (width, length, seed)면 늘 같은 모양.
import { seeded } from "./decorLayout";

export type Point = readonly [number, number];

export interface Stone {
  /** 돌 윗면 가장자리 꼭짓점 (길 가운데 기준 x=폭 방향, z=길이 방향, 볼록 다각형) */
  points: Point[];
  /** 윗면이 길 윗면(PATH_TOP)보다 내려간 정도(m) — 돌마다 조금씩 들쭉날쭉 */
  drop: number;
  /** 색 밝기 배율 */
  shade: number;
}

/** 돌길 윗면 높이 — 돌 광장 테두리(0.08)·쉼터 밑으로 들어가게 예전 길 판(0.07)과 같게 */
export const PATH_TOP = 0.07;
/** 돌 사이 틈(m) */
export const STONE_GAP = 0.07;
/** 점 간격 목표(m) — 돌 한 개가 대략 이만한 크기 */
const PITCH = 0.55;
/** 점을 이 비율만큼 빼서 큰 돌을 섞음 */
const DROP_RATE = 0.18;
/** 너무 작은 돌은 버림(㎡) */
const MIN_AREA = 0.03;

/** 볼록 다각형을 a·x + b·z ≤ c 쪽만 남기고 자름 */
function clip(poly: Point[], a: number, b: number, c: number): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i] as Point;
    const q = poly[(i + 1) % poly.length] as Point;
    const dp = a * p[0] + b * p[1] - c;
    const dq = a * q[0] + b * q[1] - c;
    if (dp <= 0) out.push(p);
    if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) {
      const t = dp / (dp - dq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return out;
}

export function polygonArea(poly: readonly Point[]): number {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i] as Point;
    const q = poly[(i + 1) % poly.length] as Point;
    s += p[0] * q[1] - q[0] * p[1];
  }
  return s / 2;
}

/** 각 변을 안쪽으로 inset 만큼 깎음 (반시계 방향 볼록 다각형) */
function inset(poly: Point[], amount: number): Point[] {
  let result = poly;
  for (let i = 0; i < poly.length && result.length >= 3; i++) {
    const p = poly[i] as Point;
    const q = poly[(i + 1) % poly.length] as Point;
    const ex = q[0] - p[0];
    const ez = q[1] - p[1];
    const len = Math.hypot(ex, ez);
    if (len < 1e-9) continue;
    // 반시계 방향이면 안쪽 = 왼쪽 = (−ez, ex). 안쪽으로 amount 떨어진 선의 안쪽 반평면을 남김
    const nx = -ez / len;
    const nz = ex / len;
    // 남길 조건: (x−p)·n ≥ amount  →  −n·x ≤ −(n·p + amount)
    result = clip(result, -nx, -nz, -(nx * p[0] + nz * p[1] + amount));
  }
  return result;
}

export function stonePathStones(width: number, length: number, seed: number): Stone[] {
  const rand = seeded(seed);
  const cols = Math.max(2, Math.round(width / PITCH));
  const rows = Math.max(2, Math.round(length / PITCH));
  const cw = width / cols;
  const rh = length / rows;
  const sites: Point[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (rand() < DROP_RATE) continue; // 점을 빼면 이웃 돌이 땅을 넓게 차지해 큰 돌이 됨
      sites.push([-width / 2 + (c + 0.15 + rand() * 0.7) * cw, -length / 2 + (r + 0.15 + rand() * 0.7) * rh]);
    }
  }
  const box: Point[] = [
    [-width / 2, -length / 2],
    [width / 2, -length / 2],
    [width / 2, length / 2],
    [-width / 2, length / 2],
  ];
  const stones: Stone[] = [];
  for (const s of sites) {
    let cell = box;
    for (const t of sites) {
      if (t === s) continue;
      if (Math.hypot(t[0] - s[0], t[1] - s[1]) > PITCH * 4) continue; // 먼 점은 이 돌의 모양에 닿지 않음
      // s 가 t 보다 가까운 쪽: (t − s)·x ≤ (|t|² − |s|²) / 2
      const a = t[0] - s[0];
      const b = t[1] - s[1];
      cell = clip(cell, a, b, (t[0] * t[0] + t[1] * t[1] - s[0] * s[0] - s[1] * s[1]) / 2);
      if (cell.length < 3) break;
    }
    if (cell.length < 3) continue;
    const ccw = polygonArea(cell) >= 0 ? cell : [...cell].reverse();
    const shrunk = inset(ccw, STONE_GAP / 2);
    if (shrunk.length < 3 || polygonArea(shrunk) < MIN_AREA) continue;
    stones.push({ points: shrunk, drop: rand() * 0.008, shade: 0.9 + rand() * 0.18 });
  }
  return stones;
}
