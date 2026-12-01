import { describe, expect, it } from "vitest";
import { cameraFovFor, horizontalFov } from "./camera";

describe("화면 비율별 화각", () => {
  it("가로로 넓은 화면은 기본 50도", () => {
    expect(cameraFovFor(1.9)).toBe(50);
  });

  it("세로 폰(402×660)은 화각을 넓혀 가로가 50도 넘게 보임", () => {
    const aspect = 402 / 660;
    const fov = cameraFovFor(aspect);
    expect(fov).toBeGreaterThan(50);
    expect(fov).toBeLessThanOrEqual(78);
    expect(horizontalFov(fov, aspect)).toBeGreaterThan(50);
  });

  it("아주 좁은 화면도 78도에서 멈춤 (과한 왜곡 방지)", () => {
    expect(cameraFovFor(0.4)).toBe(78);
    expect(cameraFovFor(0)).toBe(78);
  });
});
