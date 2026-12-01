import { describe, expect, it } from "vitest";
import { axisCoords, isSnowFace, ridgeLength, ridgeTopY, roofHeight, type RidgeShape, type RoofShape } from "./roofGeometry";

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

  it("용마루 윗선은 가운데가 낮고 양 끝으로 부드럽게 휘어 오름 (|_| 모양 아님)", () => {
    const ridge: RidgeShape = { length: 4, baseHeight: 0.25, rise: 0.35, thickness: 0.34 };
    const center = ridgeTopY(0, ridge);
    const quarter = ridgeTopY(1, ridge);
    const end = ridgeTopY(2, ridge);
    expect(center).toBeCloseTo(0.25);
    expect(end).toBeCloseTo(0.6);
    // 가운데 쪽은 거의 평평하고 끝에서 많이 오름 (곡선) — 직선이면 quarter 가 중간값
    expect(quarter - center).toBeLessThan((end - center) / 2);
    // 양쪽 대칭
    expect(ridgeTopY(-1.5, ridge)).toBeCloseTo(ridgeTopY(1.5, ridge));
  });

  it("눈은 지붕 윗부분, 처마 둘레는 기와 띠", () => {
    expect(isSnowFace(0, 0, shape, 0.8)).toBe(true);
    expect(isSnowFace(0, 0.5, shape, 0.8)).toBe(true);
    expect(isSnowFace(0, 0.95, shape, 0.8)).toBe(false);
    expect(isSnowFace(0.98, 0.98, shape, 0.8)).toBe(false);
  });

  it("눈 경계선 값이 격자선에 그대로 들어감 (경계가 톱니가 아닌 곧은 선)", () => {
    const uLine = shape.ridge + 0.8 * (1 - shape.ridge);
    const us = axisCoords(14, [-uLine, uLine, -shape.ridge, shape.ridge]);
    expect(us).toContain(Number(uLine.toFixed(6)));
    expect(us).toContain(-Number(uLine.toFixed(6)));
    expect(us[0]).toBe(-1);
    expect(us.at(-1)).toBe(1);
    for (let i = 1; i < us.length; i++) expect(us[i] ?? 0).toBeGreaterThan(us[i - 1] ?? 0);
    // 한 칸 안에서는 눈/기와가 섞이지 않음 — 칸의 양 끝이 같은 쪽
    const vs = axisCoords(14, [-0.8, 0.8]);
    for (let j = 0; j < vs.length - 1; j++) {
      for (let i = 0; i < us.length - 1; i++) {
        const a = isSnowFace((us[i] ?? 0) + 1e-6, (vs[j] ?? 0) + 1e-6, shape, 0.8);
        const b = isSnowFace((us[i + 1] ?? 0) - 1e-6, (vs[j + 1] ?? 0) - 1e-6, shape, 0.8);
        expect(a).toBe(b);
      }
    }
  });
});
