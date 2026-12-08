import { describe, expect, it } from "vitest";
import { PLAZA } from "./ground";
import { LANTERN_MIN_GAP, deckBridgeEndLanterns, isBlocked, pathLanternSpots, placeTrees, treeDensity } from "./decorLayout";
import { deckPath } from "./places";
import { RIVER_BANK, RIVER_WIDTH, bellPathAroundBridge, deckStoneBridge, distanceToRiver, segmentEnds } from "./riverLayout";

describe("소나무", () => {
  const trees = placeTrees(7);

  it("충분히 놓이고, 매번 같은 자리 (새로고침해도 같음)", () => {
    expect(trees.length).toBeGreaterThanOrEqual(36);
    expect(placeTrees(7)).toEqual(trees);
  });

  it("가운데 시야는 0, 마을 안 빈 곳은 절반쯤, 가장자리는 1", () => {
    expect(treeDensity(0, -10)).toBe(0);
    expect(treeDensity(-11, -14)).toBeGreaterThanOrEqual(0.5);
    expect(treeDensity(-30, -10)).toBe(1);
  });

  it("보신각 옆·강가 빈 눈밭에도 나무가 있음 (허전하지 않게)", () => {
    const near = trees.filter((t) => Math.abs(t.x) > 7 && Math.abs(t.x) < 18 && t.z > -24 && t.z < -6);
    expect(near.length).toBeGreaterThanOrEqual(2); // 부적 상점 자리가 옮겨져 나무가 다시 섞인 뒤 2그루
  });

  it("한쪽에 뭉치지 않음 — 왼쪽·오른쪽 나무 수가 크게 차이 나지 않음", () => {
    const left = trees.filter((t) => t.x < 0).length;
    const right = trees.length - left;
    expect(Math.abs(left - right)).toBeLessThan(trees.length * 0.35);
  });

  it("가운데 시야(광장 → 보신각 돌길 둘레)는 비움", () => {
    for (const t of trees) {
      const inCenter = Math.abs(t.x) < 7 && t.z > -16 && t.z < 8;
      expect(inCenter).toBe(false);
    }
  });

  it("장소·길·강·팻말·나중 자리·카메라 앞을 피함", () => {
    for (const t of trees) expect(isBlocked(t.x, t.z, 1.3 * t.scale)).toBe(false);
  });

  it("둥근 소나무와 전나무가 고루 섞임 (한쪽이 20% 아래·80% 위로 쏠리지 않음)", () => {
    const firs = trees.filter((t) => t.kind === "fir").length / trees.length;
    expect(firs).toBeGreaterThan(0.2);
    expect(firs).toBeLessThan(0.6);
  });

  it("나무끼리 겹치지 않음", () => {
    for (let i = 0; i < trees.length; i++) {
      for (let j = i + 1; j < trees.length; j++) {
        const a = trees[i];
        const b = trees[j];
        if (a && b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual((a.scale + b.scale) * 1.3 * 0.9 - 1e-9);
      }
    }
  });
});

describe("길가 석등", () => {
  const spots = pathLanternSpots();

  it("광장 둘레 6개 (보신각 돌길은 토막이 짧아 길가 석등 없이 광장 둘레로 충분)", () => {
    expect(spots.length).toBeGreaterThanOrEqual(6);
  });

  it("물에 빠지거나 돌길 위에 서지 않음", () => {
    for (const [x, z] of spots) {
      expect(distanceToRiver(x, z)).toBeGreaterThan(RIVER_WIDTH / 2 + RIVER_BANK + 0.3);
      for (const seg of bellPathAroundBridge()) {
        const [a, b] = segmentEnds(seg);
        const onPath = Math.abs(x - a[0]) < 1.1 && z <= Math.max(a[1], b[1]) && z >= Math.min(a[1], b[1]);
        expect(onPath).toBe(false);
      }
    }
  });

  it("소원등 돌길 위에 서지 않음 (돌길 가운데 선에서 1.2m 이상)", () => {
    const [a, b] = segmentEnds(deckPath());
    for (const [x, z] of spots) {
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
      expect(Math.hypot(x - (a[0] + t * dx), z - (a[1] + t * dz))).toBeGreaterThan(1.2);
    }
  });

  it("광장 둘레 석등은 좌우 대칭 (돌다리 끝으로 옮긴 것의 짝 하나만 빠짐)", () => {
    const pair = deckBridgeEndLanterns();
    const ring = spots.filter(([x, z]) => !pair.some(([px, pz]) => Math.hypot(x - px, z - pz) < 1e-6));
    expect(ring).toHaveLength(spots.length - 2);
    const unpaired = ring.filter(([x, z]) => !ring.some(([ox, oz]) => Math.abs(ox + x) < 1e-6 && Math.abs(oz - z) < 1e-6));
    expect(unpaired).toHaveLength(1);
  });

  it("돌다리 끝 석등 한 쌍: 다리 건너편 끝 가까이, 길 양옆 같은 거리, 돌길·강에서 떨어져 서고, 광장 둘레 옛 자리(−65°)에는 없음", () => {
    const [p1, p2] = deckBridgeEndLanterns();
    const [a, b] = segmentEnds(deckPath());
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const dist = (x: number, z: number): number => {
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(x - (a[0] + t * dx), z - (a[1] + t * dz));
    };
    const [, end] = segmentEnds(deckStoneBridge());
    for (const [x, z] of [p1, p2]) {
      expect(Math.hypot(x - end[0], z - end[1])).toBeLessThan(3);
      expect(dist(x, z)).toBeGreaterThan(1.2);
      expect(distanceToRiver(x, z)).toBeGreaterThan(RIVER_WIDTH / 2 + RIVER_BANK + 0.3);
    }
    expect(dist(p1[0], p1[1])).toBeCloseTo(dist(p2[0], p2[1]), 6);
    const old = [PLAZA.center[0] + Math.cos((-65 * Math.PI) / 180) * (PLAZA.radius + 0.7), PLAZA.center[1] + Math.sin((-65 * Math.PI) / 180) * (PLAZA.radius + 0.7)];
    expect(spots.some(([sx, sz]) => Math.hypot(sx - (old[0] ?? 0), sz - (old[1] ?? 0)) < 0.5)).toBe(false);
  });

  it("석등끼리 붙지 않음 (최소 간격 이상)", () => {
    for (let i = 0; i < spots.length; i++) {
      for (let j = i + 1; j < spots.length; j++) {
        const a = spots[i];
        const b = spots[j];
        if (a && b) expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThanOrEqual(LANTERN_MIN_GAP);
      }
    }
  });

  it("광장 안쪽이 아니라 둘레 바깥", () => {
    for (const [x, z] of spots) expect(Math.hypot(x - PLAZA.center[0], z - PLAZA.center[1])).toBeGreaterThan(PLAZA.radius);
  });
});
