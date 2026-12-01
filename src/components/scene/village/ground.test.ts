import { describe, expect, it } from "vitest";
import { PLAZA, groundHeight } from "./ground";

describe("마을 바닥", () => {
  it("광장과 마을 안쪽은 평평", () => {
    expect(groundHeight(PLAZA.center[0], PLAZA.center[1])).toBe(0);
    expect(groundHeight(8, -10)).toBe(0);
    expect(groundHeight(0, 8)).toBe(0);
  });

  it("마을 바깥은 언덕처럼 솟고, 멀수록 높음", () => {
    expect(groundHeight(0, -40)).toBeGreaterThan(0);
    expect(groundHeight(0, -50)).toBeGreaterThan(groundHeight(0, -35));
  });

  it("같은 자리는 늘 같은 높이 (새로고침해도 같은 언덕)", () => {
    expect(groundHeight(13.2, -37.5)).toBe(groundHeight(13.2, -37.5));
  });
});
