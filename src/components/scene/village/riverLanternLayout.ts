// 강 소원등 — 강물을 따라 흘러가는 등불 자리 계산. 순수 함수 (테스트 대상)
// 강 곡선(RIVER_CURVE) 중 "지금 화면에 보이는 구간"(RiverLanterns 가 카메라로 계산)만 흐르고,
// 오른쪽 화면 끝에서 나가면 바로 왼쪽 화면 끝에서 다시 들어온다.
// 다리 밑(아치 다리·돌다리)은 가려져 안 보이니 빠르게 지나간다.
// 같은 소원은 늘 같은 출발 위치·좌우 위치 (새로고침해도 같은 흐름). 방금 띄운 내 등불은 강가 팻말 앞에서 출발.
import { RIVER_BANK, RIVER_CURVE, RIVER_WIDTH, bridge, deckStoneBridge, riverZAt } from "./riverLayout";
import type { Vec2 } from "./places";

/** 흐르는 빠르기 (m/초) — 처음 0.22 는 너무 느려서 2배로 */
export const FLOW_SPEED = 0.45;
/** 물 위 높이 (River 물 띠 0.05) */
export const WATER_Y = 0.05;
/** 흐르는 구간 양 끝에서 작아지고/커지는 거리 (m) — 짧게 (화면 끝에서 바로 뿅) */
const FADE_LENGTH = 0.35;
/** 마을 안 (바닥 경계보다 조금 안쪽) — 화면 계산 전 기본 구간·팻말 찾기용 */
const VILLAGE = { centerZ: -8, xScale: 0.8, radius: 19 };

const CUMULATIVE: readonly number[] = RIVER_CURVE.reduce<number[]>((acc, p, i) => {
  const prev = RIVER_CURVE[i - 1];
  acc.push(i === 0 || !prev ? 0 : (acc[i - 1] ?? 0) + Math.hypot(p[0] - prev[0], p[1] - prev[1]));
  return acc;
}, []);
/** 강 곡선 전체 길이 */
export const RIVER_TOTAL = CUMULATIVE[CUMULATIVE.length - 1] ?? 0;
const RIVER_TOTAL_RAW = RIVER_TOTAL;

function inVillage(x: number, z: number): boolean {
  return Math.hypot(x * VILLAGE.xScale, z - VILLAGE.centerZ) < VILLAGE.radius;
}

/** 강 곡선 위 거리 s 의 점과 흐르는 방향(단위 벡터) — 방향은 앞뒤 DIR_WINDOW 지점을 이어 부드럽게.
 * 직선 조각의 방향을 그대로 쓰면 조각이 바뀔 때 방향이 확 꺾여, 옆으로 떨어진 등불이 툭 튀고 버벅여 보였다(급한 굽이) */
const DIR_WINDOW = 0.5;
export function riverPointAt(s: number): { x: number; z: number; dirX: number; dirZ: number } {
  const p = pointOnCurve(s);
  const ahead = pointOnCurve(Math.min(RIVER_TOTAL_RAW, s + DIR_WINDOW));
  const behind = pointOnCurve(Math.max(0, s - DIR_WINDOW));
  const dx = ahead.x - behind.x;
  const dz = ahead.z - behind.z;
  const len = Math.hypot(dx, dz) || 1;
  return { x: p.x, z: p.z, dirX: dx / len, dirZ: dz / len };
}

function pointOnCurve(s: number): { x: number; z: number } {
  for (let i = 0; i < RIVER_CURVE.length - 1; i += 1) {
    const a = RIVER_CURVE[i];
    const b = RIVER_CURVE[i + 1];
    const s0 = CUMULATIVE[i] ?? 0;
    const s1 = CUMULATIVE[i + 1] ?? 0;
    if (!a || !b || s > s1) continue;
    const len = s1 - s0 || 1;
    const t = Math.max(0, (s - s0) / len);
    return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t };
  }
  const last = RIVER_CURVE[RIVER_CURVE.length - 1] ?? [0, 0];
  return { x: last[0], z: last[1] };
}

/** 흐르는 구간 [시작, 끝] (강 곡선 위 거리). 끝에 닿으면 시작으로 돌아옴 */
export interface RiverRange {
  start: number;
  end: number;
}

/** 화면 계산 전 기본 구간 — 마을 안 전체 */
export const VILLAGE_RANGE: RiverRange = ((): RiverRange => {
  let start = Infinity;
  let end = -Infinity;
  for (let s = 0; s <= RIVER_TOTAL; s += 0.2) {
    const p = riverPointAt(s);
    if (!inVillage(p.x, p.z)) continue;
    start = Math.min(start, s);
    end = Math.max(end, s);
  }
  return { start, end };
})();

/**
 * 화면에 보이는 강 구간 — samples: 강 곡선 위 거리 s 와 그 점이 화면 안인지.
 * 보이는 점들의 처음~끝에 margin 만큼 바깥을 더함 (화면 끝 바로 바깥에서 다 큰 크기로 들어오게).
 * 보이는 점이 거의 없으면 기본 구간.
 */
export function visibleRange(samples: readonly { s: number; visible: boolean }[], margin: number): RiverRange {
  const seen = samples.filter((p) => p.visible).map((p) => p.s);
  if (seen.length < 2) return VILLAGE_RANGE;
  return { start: Math.max(0, Math.min(...seen) - margin), end: Math.min(RIVER_TOTAL, Math.max(...seen) + margin) };
}

/** 다리 밑을 지날 때 빠르기 배수 — 다리에 가려진 동안 오래 안 보이지 않게 */
export const UNDER_BRIDGE_BOOST = 4;

/** 강 곡선 위에서 (x, z)와 가장 가까운 곳 (마을 안에서만 찾음) */
function nearestS(x: number, z: number): number {
  let best = { s: VILLAGE_RANGE.start, d: Infinity };
  for (let s = VILLAGE_RANGE.start; s <= VILLAGE_RANGE.end; s += 0.1) {
    const p = riverPointAt(s);
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < best.d) best = { s, d };
  }
  return best.s;
}

/** 돌다리 폭 (SkyDeck 돌판 1.8) */
const STONE_BRIDGE_WIDTH = 1.8;

/**
 * 다리 밑 구간들 [시작, 끝] (강 곡선 위 거리) — 다리는 강을 가로질러 놓여서, 강을 따라 가려지는 길이는
 * 다리 "폭"(아치 2.4 · 돌다리 1.8) + 앞뒤 여유. (예전엔 다리 길이로 잡아 빨라지는 구간이 2배 넘게 길었다)
 */
export const UNDER_BRIDGES: readonly (readonly [number, number])[] = [
  { center: bridge().center, width: bridge().width },
  { center: deckStoneBridge().center, width: STONE_BRIDGE_WIDTH },
].map((b) => {
  const at = nearestS(b.center[0], b.center[1]);
  const half = b.width / 2 + 0.3;
  return [at - half, at + half] as const;
});

/** 다리 앞뒤에서 빠르기를 올리고 내리는 거리 (m) — 한 번에 바뀌면 버퍼링처럼 휙 건너뛰어 보임 */
const SPEED_RAMP = 0.8;

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/** 이 자리 흐르는 빠르기 (m/초) — 다리 밑이면 빠르게, 앞뒤 SPEED_RAMP 동안 부드럽게 바뀜 */
export function flowSpeedAt(s: number): number {
  let boost = 0;
  for (const [a, b] of UNDER_BRIDGES) {
    boost = Math.max(boost, Math.min(smoothstep(a - SPEED_RAMP, a, s), 1 - smoothstep(b, b + SPEED_RAMP, s)));
  }
  return FLOW_SPEED * (1 + (UNDER_BRIDGE_BOOST - 1) * boost);
}

/** 빠르기가 자리마다 달라서, "곡선 처음에서 여기까지 걸리는 시간" 표를 미리 만들어 시간 ↔ 위치를 바꾼다 */
const TABLE_STEP = 0.05;
const TIME_AT: readonly number[] = ((): number[] => {
  const out = [0];
  for (let s = TABLE_STEP; s <= RIVER_TOTAL + 1e-9; s += TABLE_STEP) {
    out.push((out[out.length - 1] ?? 0) + TABLE_STEP / flowSpeedAt(s - TABLE_STEP / 2));
  }
  return out;
})();

/** 곡선 처음에서 s 까지 걸리는 시간 */
export function timeToS(s: number): number {
  const i = Math.max(0, Math.min(TIME_AT.length - 1, s / TABLE_STEP));
  const lo = Math.floor(i);
  const hi = Math.min(TIME_AT.length - 1, lo + 1);
  return (TIME_AT[lo] ?? 0) + ((TIME_AT[hi] ?? 0) - (TIME_AT[lo] ?? 0)) * (i - lo);
}

/** 곡선 처음에서 tau 초 흐른 곳 */
export function sAtTime(tau: number): number {
  let lo = 0;
  let hi = TIME_AT.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if ((TIME_AT[mid] ?? 0) <= tau) lo = mid;
    else hi = mid;
  }
  const t0 = TIME_AT[lo] ?? 0;
  const t1 = TIME_AT[hi] ?? t0;
  const f = t1 > t0 ? (tau - t0) / (t1 - t0) : 0;
  return Math.min(RIVER_TOTAL, (lo + Math.max(0, Math.min(1, f))) * TABLE_STEP);
}

/** 구간 한 바퀴 흐르는 데 걸리는 시간(초) */
export function loopSeconds(range: RiverRange): number {
  return Math.max(0.001, timeToS(range.end) - timeToS(range.start));
}

/** 정수 → 0~1 (같은 수면 늘 같은 값) */
function hash01(n: number, salt: number): number {
  const v = Math.sin(n * 12.9898 + salt * 78.233) * 43758.5453;
  return v - Math.floor(v);
}

export interface RiverLanternSeed {
  /** 시간 0 일 때 한 바퀴 중 어디쯤인지 (0~1) — 구간 길이가 화면마다 달라도 고르게 흩어지게 비율로 */
  fraction: number;
  /** 강 가운데에서 옆으로 (-1 ~ 1, 물 폭 안쪽 비율) */
  lateral: number;
  /** 흔들림 위상 */
  phase: number;
}

/** 소원 번호마다 늘 같은 출발 위치·좌우 위치 */
export function riverSeedFor(id: number): RiverLanternSeed {
  return { fraction: hash01(id, 11), lateral: hash01(id, 12) * 2 - 1, phase: hash01(id, 13) * Math.PI * 2 };
}

/** 등불끼리 이만큼(m)은 떨어지게 — 몸통이 약 0.3m 라 겹쳐 보이지 않는 거리 */
export const MIN_LANTERN_GAP = 0.9;
/** 자리를 못 찾으면 이 횟수만큼 다른 후보를 시도 */
const SEED_TRIES = 24;
/** 등불이 놓이는 폭 (riverLanternPose 의 옆 위치와 같은 식) */
const LATERAL_METERS = (RIVER_WIDTH / 2) * 0.55;

/** 두 등불 사이 거리(m) — 한 바퀴는 이어져 있으므로 가까운 쪽으로 잼 */
export function seedDistance(a: RiverLanternSeed, b: RiverLanternSeed, loopMeters: number): number {
  const df = Math.abs(a.fraction - b.fraction);
  const along = Math.min(df, 1 - df) * loopMeters;
  const across = Math.abs(a.lateral - b.lateral) * LATERAL_METERS;
  return Math.hypot(along, across);
}

/**
 * 여러 소원의 자리를 한꺼번에 정한다 — 번호별 무작위만으로는 두 등불이 같은 자리에 겹칠 수 있어서,
 * 번호 순서대로 자리를 정하면서 앞서 정한 등불과 MIN_LANTERN_GAP 안에 들면 다른 자리를 다시 뽑는다.
 * 번호가 작은 순서로 정하므로 새 소원(번호가 가장 큼)이 생겨도 기존 등불 자리는 안 바뀐다.
 */
export function riverSeedsFor(ids: readonly number[], range: RiverRange = VILLAGE_RANGE): Map<number, RiverLanternSeed> {
  const loopMeters = Math.max(1, range.end - range.start);
  const placed: RiverLanternSeed[] = [];
  const out = new Map<number, RiverLanternSeed>();
  for (const id of [...new Set(ids)].sort((a, b) => a - b)) {
    let best: RiverLanternSeed = riverSeedFor(id);
    let bestGap = -1;
    for (let attempt = 0; attempt < SEED_TRIES; attempt += 1) {
      const candidate: RiverLanternSeed =
        attempt === 0
          ? riverSeedFor(id)
          : { fraction: hash01(id, 100 + attempt * 3), lateral: hash01(id, 101 + attempt * 3) * 2 - 1, phase: hash01(id, 13) * Math.PI * 2 };
      const gap = placed.reduce((m, o) => Math.min(m, seedDistance(candidate, o, loopMeters)), Infinity);
      if (gap > bestGap) {
        best = candidate;
        bestGap = gap;
      }
      if (gap >= MIN_LANTERN_GAP) break;
    }
    placed.push(best);
    out.set(id, best);
  }
  return out;
}

export interface RiverLanternPose {
  x: number;
  y: number;
  z: number;
  /** 흐르는 방향으로 돌린 각도 */
  rotationY: number;
  /** 0~1 — 구간 끝에서 작아지고 처음에서 커짐 */
  scale: number;
}

/** time(초)일 때 등불 자리 — range 안에서 흐르다 끝에 닿으면 바로 시작으로 */
export function riverLanternPose(seed: RiverLanternSeed, time: number, range: RiverRange = VILLAGE_RANGE): RiverLanternPose {
  const loop = loopSeconds(range);
  const tau = (((seed.fraction * loop + time) % loop) + loop) % loop;
  const s = sAtTime(timeToS(range.start) + tau);
  const p = riverPointAt(s);
  // 물 폭 안쪽 (테두리에 붙지 않게 반폭의 55%까지)
  const side = seed.lateral * (RIVER_WIDTH / 2) * 0.55;
  const fade = Math.min(1, (s - range.start) / FADE_LENGTH, (range.end - s) / FADE_LENGTH);
  return {
    x: p.x - p.dirZ * side,
    y: WATER_Y + Math.sin(time * 1.6 + seed.phase) * 0.025,
    z: p.z + p.dirX * side,
    rotationY: Math.atan2(p.dirX, p.dirZ) + Math.sin(time * 0.7 + seed.phase) * 0.25,
    scale: Math.max(0, fade),
  };
}

/** 강가 "소원등 띄우기" 팻말 — 돌 광장 쪽(카메라 쪽) 강가, 아치 다리 왼쪽 */
const SIGN_X = -4.6;
export const RIVER_SIGN: { position: Vec2; rotationY: number; halfWidth: number } = {
  position: [SIGN_X, (riverZAt(SIGN_X) ?? -8) + RIVER_WIDTH / 2 + RIVER_BANK + 0.9],
  rotationY: 0.22,
  halfWidth: 0.875,
};

const SIGN_S = nearestS(RIVER_SIGN.position[0], RIVER_SIGN.position[1]);

/** 방금 띄운 등불은 팻말보다 이만큼 상류에서 출발 (m) — 흘러서 팻말 앞을 지나가게 */
const SPAWN_UPSTREAM = 1.2;
/** 방금 띄운 등불이 작게 시작해 다 커지는 데 걸리는 시간(초) — 툭 나타나지 않게 */
export const SPAWN_GROW_SECONDS = 1.2;

/** 방금 띄운 내 등불 — 지금(time) 팻말 조금 위쪽 강물에서 출발하도록 맞춤 */
export function riverSeedFromSign(id: number, time: number, range: RiverRange = VILLAGE_RANGE): RiverLanternSeed {
  const seed = riverSeedFor(id);
  const loop = loopSeconds(range);
  const target = Math.min(range.end, Math.max(range.start, SIGN_S - SPAWN_UPSTREAM));
  const tau = timeToS(target) - timeToS(range.start);
  return { ...seed, fraction: ((((tau - time) / loop) % 1) + 1) % 1, lateral: seed.lateral * 0.4 };
}
