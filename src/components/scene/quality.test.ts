import { describe, expect, it } from "vitest";
import { LOW_DPR, MIN_SMOOTH_FPS, nextDpr, startDpr } from "./quality";

describe("화질 자동 조정", () => {
  it("시작 픽셀 비율은 최대 1.5, 기기 값이 낮으면 기기 값", () => {
    expect(startDpr(3)).toBe(1.5);
    expect(startDpr(1)).toBe(1);
  });

  it("충분히 부드러우면 그대로", () => {
    expect(nextDpr(60, 1.5)).toBe(1.5);
    expect(nextDpr(MIN_SMOOTH_FPS, 1.5)).toBe(1.5);
  });

  it("느리면 낮춤, 이미 낮으면 더 올리지 않음", () => {
    expect(nextDpr(24, 1.5)).toBe(LOW_DPR);
    expect(nextDpr(24, 0.8)).toBe(0.8);
  });
});
