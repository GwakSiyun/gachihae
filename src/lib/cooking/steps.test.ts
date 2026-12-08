import { describe, expect, it } from "vitest";
import { RECIPES, nextStep } from "./steps";

describe("요리 단계", () => {
  it("만두: 피 밀기 → 소 넣기 → 접기 → 찌기, 마지막 뒤엔 없음", () => {
    expect(RECIPES.mandu.map((s) => s.id)).toEqual(["dough", "filling", "folding", "steaming"]);
    expect(nextStep("mandu", "dough")?.id).toBe("filling");
    expect(nextStep("mandu", "steaming")).toBeNull();
  });

  it("떡국: 떡 썰기 → 국물 우리기 → 재료 준비 → 담기, 마지막 뒤엔 없음", () => {
    expect(RECIPES.tteokguk.map((s) => s.id)).toEqual(["slicing", "broth", "toppings", "serving"]);
    expect(nextStep("tteokguk", "slicing")?.id).toBe("broth");
    expect(nextStep("tteokguk", "serving")).toBeNull();
  });

  it("단계 이름이 레시피끼리 겹치지 않음", () => {
    const ids = [...RECIPES.mandu, ...RECIPES.tteokguk].map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
