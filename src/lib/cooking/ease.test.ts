import { describe, expect, it } from "vitest";
import { clamp01, ease, lerp, segment } from "./ease";

describe("연출 계산", () => {
  it("lerp·clamp01", () => {
    expect(lerp(10, 20, 0.5)).toBe(15);
    expect(clamp01(-1)).toBe(0);
    expect(clamp01(2)).toBe(1);
  });
  it("ease 는 양끝 고정, 가운데 0.5", () => {
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    expect(ease(0.5)).toBe(0.5);
  });
  it("segment 는 구간 밖에서 0 또는 1", () => {
    expect(segment(0.1, 0.2, 0.6)).toBe(0);
    expect(segment(0.4, 0.2, 0.6)).toBeCloseTo(0.5, 6);
    expect(segment(0.9, 0.2, 0.6)).toBe(1);
  });
});
