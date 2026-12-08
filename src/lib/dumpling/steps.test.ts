import { describe, expect, it } from "vitest";
import { STEPS, nextStep } from "./steps";

describe("만두 단계", () => {
  it("피 밀기 → 소 넣기 → 접기 → 찌기 순서, 마지막 뒤엔 없음", () => {
    expect(STEPS.map((s) => s.id)).toEqual(["dough", "filling", "folding", "steaming"]);
    expect(nextStep("dough")?.id).toBe("filling");
    expect(nextStep("filling")?.id).toBe("folding");
    expect(nextStep("folding")?.id).toBe("steaming");
    expect(nextStep("steaming")).toBeNull();
  });
});
