import { describe, expect, it } from "vitest";
import { roofHeight, type RoofShape } from "./roofGeometry";

const shape: RoofShape = { width: 8, depth: 6, height: 2, ridge: 0.4, cornerLift: 0.6, curve: 1.6 };

describe("기와지붕 높이", () => {
  it("용마루(가운데 가로선)는 평평하게 가장 높음", () => {
    expect(roofHeight(0, 0, shape)).toBeCloseTo(2);
    expect(roofHeight(0.4, 0, shape)).toBeCloseTo(2);
  });

  it("처마 가운데는 0", () => {
    expect(roofHeight(0, 1, shape)).toBeCloseTo(0);
    expect(roofHeight(1, 0, shape)).toBeCloseTo(0);
  });

  it("귀퉁이 처마 끝은 위로 들림 (추녀)", () => {
    expect(roofHeight(1, 1, shape)).toBeCloseTo(0.6);
    expect(roofHeight(1, 1, shape)).toBeGreaterThan(roofHeight(0, 1, shape));
  });

  it("면은 오목 — 중간 지점이 직선보다 낮음", () => {
    const straight = { ...shape, curve: 1 };
    expect(roofHeight(0, 0.5, shape)).toBeLessThan(roofHeight(0, 0.5, straight));
  });
});
