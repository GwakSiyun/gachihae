import { describe, expect, it } from "vitest";
import { MAP_LINKS, MAP_NODES, arrowRotation, nearestNode } from "./minimapLayout";

describe("미니맵 타일", () => {
  it("타일 칸이 겹치지 않음", () => {
    const cells = MAP_NODES.map((n) => `${n.col},${n.row}`);
    expect(new Set(cells).size).toBe(cells.length);
  });

  it("실제 방향대로: 보신각이 위, 광장이 아래, 강가 왼쪽, 소원등 오른쪽", () => {
    const at = (id: string): { col: number; row: number } => MAP_NODES.find((n) => n.id === id) ?? { col: -1, row: -1 };
    expect(at("bell").row).toBeLessThan(at("plaza").row);
    expect(at("river").col).toBeLessThan(at("deck").col);
  });

  it("연결선은 있는 타일끼리만", () => {
    const ids = new Set(MAP_NODES.map((n) => n.id));
    for (const [a, b] of MAP_LINKS) {
      expect(ids.has(a)).toBe(true);
      expect(ids.has(b)).toBe(true);
    }
  });

  it("가장 가까운 장소", () => {
    for (const n of MAP_NODES) expect(nearestNode(n.world[0], n.world[1])).toBe(n.id);
  });
});

describe("미니맵 방향 화살표", () => {
  const norm = (d: number): number => ((d % 360) + 360) % 360;
  it("북쪽(보신각, facing π)을 보면 위, 남쪽(facing 0)을 보면 아래", () => {
    expect(norm(arrowRotation(Math.PI))).toBeCloseTo(0, 6);
    expect(norm(arrowRotation(0))).toBeCloseTo(180, 6);
  });

  it("동쪽(+x, facing π/2)을 보면 오른쪽(시계 방향 90도)", () => {
    expect(norm(arrowRotation(Math.PI / 2))).toBeCloseTo(90, 6);
  });

  it("실제 길 없는 강가–보신각은 연결 안 됨, 보신각–소원등은 연결", () => {
    const has = (a: string, b: string): boolean => MAP_LINKS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
    expect(has("river", "bell")).toBe(false);
    expect(has("bell", "deck")).toBe(true);
  });
});
