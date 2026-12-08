import { describe, expect, it } from "vitest";
import { STEPS, nextStep } from "./steps";

describe("만두 단계", () => {
  it("피 밀기 → 소 넣기 순서, 마지막 뒤엔 없음", () => {
    expect(STEPS.map((s) => s.id)).toEqual(["dough", "filling"]);
    expect(nextStep("dough")?.id).toBe("filling");
    expect(nextStep("filling")).toBeNull();
  });
});
