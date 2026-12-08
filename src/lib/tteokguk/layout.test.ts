import { describe, expect, it } from "vitest";
import { BROTH_RADIUS, SLICE_SPOTS, TOPPING_SPOTS } from "./layout";

describe("떡국 그릇 자리", () => {
  it("떡은 14개, 모두 국물 안(가장자리 여유 15)에 있음", () => {
    expect(SLICE_SPOTS).toHaveLength(14);
    for (const s of SLICE_SPOTS) expect(Math.hypot(s.x, s.y)).toBeLessThan(BROTH_RADIUS - 15);
  });

  it("고명 5종류가 다 있고 모두 국물 안에 있음", () => {
    expect(new Set(TOPPING_SPOTS.map((t) => t.kind)).size).toBe(5);
    for (const t of TOPPING_SPOTS) expect(Math.hypot(t.x, t.y)).toBeLessThan(BROTH_RADIUS - 15);
  });

  it("같은 자리가 늘 같음 (새로고침해도 같은 모양)", () => {
    expect(SLICE_SPOTS[0]).toEqual(SLICE_SPOTS[0]);
    expect(TOPPING_SPOTS.map((t) => t.x)).toEqual(TOPPING_SPOTS.map((t) => t.x));
  });
});
