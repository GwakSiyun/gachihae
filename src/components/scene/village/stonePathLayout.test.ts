import { describe, expect, it } from "vitest";
import { STONE_GAP, polygonArea, stonePathStones, type Point } from "./stonePathLayout";

function inside(poly: readonly Point[], x: number, z: number): boolean {
  // 반시계 볼록 다각형 안
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i] as Point;
    const q = poly[(i + 1) % poly.length] as Point;
    if ((q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]) < -1e-9) return false;
  }
  return true;
}

describe("돌길 돌 배치", () => {
  for (const [width, length] of [[1.5, 9.8], [2.2, 6.4], [1.5, 2.0]] as const) {
    const stones = stonePathStones(width, length, 7);

    it(`폭 ${width} · 길이 ${length}: 같은 값이면 늘 같은 모양 (새로고침해도)`, () => {
      expect(stonePathStones(width, length, 7)).toEqual(stones);
      expect(stonePathStones(width, length, 8)).not.toEqual(stones);
    });

    it(`폭 ${width} · 길이 ${length}: 길 밖으로 삐져나오지 않음`, () => {
      expect(stones.length).toBeGreaterThan(3);
      for (const s of stones) for (const [x, z] of s.points) {
        expect(Math.abs(x)).toBeLessThanOrEqual(width / 2 + 1e-6);
        expect(Math.abs(z)).toBeLessThanOrEqual(length / 2 + 1e-6);
      }
    });

    it(`폭 ${width} · 길이 ${length}: 돌끼리 겹치지 않고 틈이 있음`, () => {
      // 길 위 점을 흩뿌려 한 점이 두 돌에 동시에 들어가지 않는지 확인
      const probe = seededProbe(width, length);
      for (const [x, z] of probe) expect(stones.filter((s) => inside(s.points, x, z)).length).toBeLessThanOrEqual(1);
    });

    it(`폭 ${width} · 길이 ${length}: 돌이 길의 대부분을 덮고 (틈이 보일 만큼은 남김)`, () => {
      const covered = stones.reduce((sum, s) => sum + polygonArea(s.points), 0);
      const ratio = covered / (width * length);
      expect(ratio).toBeGreaterThan(0.6);
      expect(ratio).toBeLessThan(0.95);
    });
  }

  it("돌 크기·모양이 제각각 (꼭짓점 수와 넓이가 다양함)", () => {
    const stones = stonePathStones(2.2, 6.4, 3);
    const areas = stones.map((s) => polygonArea(s.points));
    expect(new Set(stones.map((s) => s.points.length)).size).toBeGreaterThanOrEqual(3);
    expect(Math.max(...areas) / Math.min(...areas)).toBeGreaterThan(2.5);
  });

  it("틈 간격: 이웃한 돌 사이가 틈보다 좁지 않음", () => {
    const stones = stonePathStones(1.5, 4, 5);
    for (let i = 0; i < stones.length; i++) {
      for (let j = i + 1; j < stones.length; j++) {
        const a = stones[i]?.points ?? [];
        const b = stones[j]?.points ?? [];
        for (const p of a) for (const q of b) expect(Math.hypot(p[0] - q[0], p[1] - q[1])).toBeGreaterThan(STONE_GAP * 0.4);
      }
    }
  });
});

function seededProbe(width: number, length: number): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i < 400; i++) {
    const u = ((i * 7919) % 1000) / 1000;
    const v = ((i * 104729) % 997) / 997;
    pts.push([(u - 0.5) * width, (v - 0.5) * length]);
  }
  return pts;
}
