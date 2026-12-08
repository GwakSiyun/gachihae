import { describe, expect, it } from "vitest";
import { FLAT_RADIUS, doughPath, doughPoints } from "./doughShape";

describe("반죽 모양", () => {
  it("다 펴지면(1) 모든 점이 같은 반지름 = 동그란 만두피", () => {
    for (const [x, y] of doughPoints(1)) expect(Math.hypot(x, y)).toBeCloseTo(FLAT_RADIUS, 6);
  });

  it("덩어리(0)는 울퉁불퉁 (반지름이 서로 다름) 그리고 피보다 작음", () => {
    const radii = doughPoints(0).map(([x, y]) => Math.hypot(x, y));
    expect(Math.max(...radii) - Math.min(...radii)).toBeGreaterThan(8);
    expect(Math.max(...radii)).toBeLessThan(FLAT_RADIUS);
  });

  it("범위 밖 값은 0~1 로 고정, path 는 닫힌 곡선", () => {
    expect(doughPoints(2)).toEqual(doughPoints(1));
    expect(doughPoints(-1)).toEqual(doughPoints(0));
    const d = doughPath(0.5);
    expect(d.startsWith("M ")).toBe(true);
    expect(d.endsWith("Z")).toBe(true);
  });
});
