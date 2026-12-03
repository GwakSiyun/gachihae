import { describe, expect, it } from "vitest";
import { RIVER_WIDTH, distanceToRiver } from "./riverLayout";
import {
  FLOW_SPEED,
  RIVER_SIGN,
  RIVER_TOTAL,
  UNDER_BRIDGES,
  UNDER_BRIDGE_BOOST,
  VILLAGE_RANGE,
  flowSpeedAt,
  loopSeconds,
  riverLanternPose,
  riverPointAt,
  riverSeedFor,
  riverSeedFromSign,
  sAtTime,
  timeToS,
  visibleRange,
} from "./riverLanternLayout";
import { walkHeight } from "./walkable";

const seed = (fraction: number): { fraction: number; lateral: number; phase: number } => ({ fraction, lateral: 0, phase: 0 });

describe("강 소원등 흐름", () => {
  it("기본 구간(마을 안)이 충분히 김", () => {
    expect(VILLAGE_RANGE.end - VILLAGE_RANGE.start).toBeGreaterThan(20);
  });

  it("언제든 물 위 (강 폭 안쪽)", () => {
    for (let id = 1; id <= 40; id += 1) {
      for (const t of [0, 13.7, 95, 400]) {
        const p = riverLanternPose(riverSeedFor(id), t);
        expect(distanceToRiver(p.x, p.z)).toBeLessThan(RIVER_WIDTH / 2);
      }
    }
  });

  it("시간이 지나면 하류로 흘러감 (강은 왼쪽에서 오른쪽으로)", () => {
    const a = riverLanternPose(seed(0.3), 0);
    const b = riverLanternPose(seed(0.3), 3);
    expect(b.x).toBeGreaterThan(a.x);
  });

  it("같은 소원은 늘 같은 출발", () => {
    expect(riverSeedFor(7)).toEqual(riverSeedFor(7));
  });

  it("방금 띄운 등불은 팻말 조금 위쪽 강물에서 출발", () => {
    const p = riverLanternPose(riverSeedFromSign(99, 42), 42);
    expect(Math.hypot(p.x - RIVER_SIGN.position[0], p.z - RIVER_SIGN.position[1])).toBeLessThan(3.5);
  });

  it("팻말은 강물 밖 강가 (걸을 수 있는 땅 옆)", () => {
    const [x, z] = RIVER_SIGN.position;
    expect(distanceToRiver(x, z)).toBeGreaterThan(RIVER_WIDTH / 2);
    expect(walkHeight(x, z + 1.6)).toBe(0);
  });
});

describe("화면에 보이는 구간 안에서만 흐르고, 끝에서 나가면 바로 처음으로", () => {
  const range = { start: 20, end: 40 };

  it("보이는 점들의 처음~끝 + 여유", () => {
    const samples = Array.from({ length: 101 }, (_, i) => ({ s: i * 0.6, visible: i * 0.6 >= 18 && i * 0.6 <= 42 }));
    const r = visibleRange(samples, 0.5);
    expect(r.start).toBeCloseTo(17.5, 5);
    expect(r.end).toBeCloseTo(42.5, 5);
  });

  it("보이는 점이 없으면 기본 구간", () => {
    expect(visibleRange([{ s: 1, visible: false }], 0.5)).toEqual(VILLAGE_RANGE);
  });

  it("늘 구간 안에 있음", () => {
    for (let id = 1; id <= 30; id += 1) {
      for (const t of [0, 7, 33.3, 500]) {
        const p = riverLanternPose(riverSeedFor(id), t, range);
        const startP = riverPointAt(range.start);
        const endP = riverPointAt(range.end);
        expect(p.x).toBeGreaterThan(Math.min(startP.x, endP.x) - 1);
        expect(p.x).toBeLessThan(Math.max(startP.x, endP.x) + 1);
      }
    }
  });

  it("끝에서 나가는 순간 바로 처음에 다 큰 크기로 (빈 시간 1초 미만)", () => {
    const loop = loopSeconds(range);
    const before = riverLanternPose(seed(0), loop - 1, range);
    const after = riverLanternPose(seed(0), loop + 1, range);
    expect(before.scale).toBe(1);
    expect(after.scale).toBe(1);
    expect(Math.hypot(after.x - riverPointAt(range.start).x, after.z - riverPointAt(range.start).z)).toBeLessThan(1);
  });
});

describe("다리 밑은 빠르게", () => {
  it("다리 두 곳 밑에서만 빠르기 배수, 구간은 다리 폭 정도", () => {
    expect(UNDER_BRIDGES).toHaveLength(2);
    for (const [a, b] of UNDER_BRIDGES) {
      expect(flowSpeedAt((a + b) / 2)).toBe(FLOW_SPEED * UNDER_BRIDGE_BOOST);
      expect(flowSpeedAt(b + 1)).toBe(FLOW_SPEED);
      expect(b - a).toBeLessThan(3.5);
    }
  });

  it("빠르기가 다리 앞뒤에서 한 번에 바뀌지 않고 부드럽게 (0.1m 마다 변화가 작음)", () => {
    for (const [a, b] of UNDER_BRIDGES) {
      for (let s = a - 1.2; s <= b + 1.2; s += 0.1) {
        expect(Math.abs(flowSpeedAt(s + 0.1) - flowSpeedAt(s))).toBeLessThan(FLOW_SPEED * 0.6);
      }
    }
  });

  it("굽이에서도 위치가 툭 튀지 않음 (0.02초마다 움직인 거리가 고르게 작음)", () => {
    const sd = { fraction: 0, lateral: 1, phase: 0 }; // 강 가장자리 쪽 (튀면 가장 크게 튐)
    let prev = riverLanternPose(sd, 0);
    for (let t = 0.02; t < 120; t += 0.02) {
      const p = riverLanternPose(sd, t);
      const moved = Math.hypot(p.x - prev.x, p.z - prev.z);
      if (p.scale === 1 && prev.scale === 1) expect(moved).toBeLessThan(0.06); // 최대 빠르기 1.8m/초 × 0.02초 + 여유
      prev = p;
    }
  });

  it("시간 ↔ 위치 변환이 서로 맞음", () => {
    for (const s of [0, 3.3, RIVER_TOTAL / 2, RIVER_TOTAL - 0.2]) expect(sAtTime(timeToS(s))).toBeCloseTo(s, 2);
  });
});
