import { describe, expect, it } from "vitest";
import { BELL_SHAPE, bellProfile, sideRadius } from "./bellProfile";

describe("범종 옆모습", () => {
  it("옆면이 직선보다 바깥으로 볼록 (가운데가 양 끝을 이은 선보다 넓음)", () => {
    const top = sideRadius(BELL_SHAPE.shoulderY);
    const bottom = sideRadius(0);
    const mid = sideRadius(BELL_SHAPE.shoulderY / 2);
    expect(mid).toBeGreaterThan((top + bottom) / 2 + 0.05);
  });

  it("아래로 갈수록 넓어지는 사다리꼴 (어깨 < 아래)", () => {
    expect(sideRadius(0)).toBeGreaterThan(sideRadius(BELL_SHAPE.shoulderY));
  });

  it("점은 위에서 아래로, 정수리 가운데에서 시작해 입(높이 0)에서 끝나고 입은 살짝 오므림", () => {
    const pts = bellProfile();
    expect(pts[0]).toEqual([0, BELL_SHAPE.height]);
    const last = pts[pts.length - 1];
    const beforeLast = pts[pts.length - 2];
    expect(last?.[1]).toBe(0);
    expect(last?.[0]).toBeLessThan(beforeLast?.[0] ?? 0);
    for (let i = 1; i < pts.length; i++) expect(pts[i]?.[1]).toBeLessThanOrEqual(pts[i - 1]?.[1] ?? Infinity);
  });
});
