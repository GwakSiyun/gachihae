import { describe, expect, it } from "vitest";
import { ridgeLength, roofHeight, type RoofShape } from "./roofGeometry";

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

  it("용마루 길이 = 평평한 꼭대기 구간과 정확히 같음 (양 끝이 지붕 위에 붙음, 삐져나오지 않음)", () => {
    const half = ridgeLength(shape) / 2;
    expect(ridgeLength(shape)).toBeCloseTo(3.2);
    // 양 끝 바로 위까지는 꼭대기 높이 그대로
    expect(roofHeight(half / (shape.width / 2), 0, shape)).toBeCloseTo(shape.height);
    // 양 끝을 조금만 넘으면 지붕이 내려가기 시작
    expect(roofHeight((half + 0.3) / (shape.width / 2), 0, shape)).toBeLessThan(shape.height);
  });
});
