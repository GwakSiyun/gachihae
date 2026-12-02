import { describe, expect, it } from "vitest";
import { cameraFovFor, elevationBelowTopDeg, horizontalFov, topEdgeElevationDeg } from "./camera";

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

describe("위쪽 버튼 줄 밑 각도", () => {
  it("0px 아래면 화면 맨 위 가장자리와 같음", () => {
    const fov = cameraFovFor(390 / 844);
    expect(elevationBelowTopDeg(fov, 844, 0)).toBeCloseTo(topEdgeElevationDeg(fov), 6);
  });

  it("버튼 줄(120px)만큼 내려가면 각도가 낮아짐 — 폰(세로)", () => {
    const fov = cameraFovFor(390 / 844);
    const top = topEdgeElevationDeg(fov);
    const safe = elevationBelowTopDeg(fov, 844, 120);
    expect(safe).toBeLessThan(top - 5);
    expect(safe).toBeGreaterThan(0); // 그래도 수평선 위 하늘은 남음
  });


  it("화면 높이를 넘는 값·음수도 멈추지 않음", () => {
    const fov = 60;
    expect(Number.isFinite(elevationBelowTopDeg(fov, 0, 120))).toBe(true);
    expect(elevationBelowTopDeg(fov, 500, -10)).toBeCloseTo(topEdgeElevationDeg(fov), 6);
  });
});
