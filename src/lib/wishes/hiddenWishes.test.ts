import { describe, expect, it } from "vitest";
import { HIDDEN_LIMIT, addHidden, parseHidden } from "./hiddenWishes";
import { isTap, pickNearest } from "./pickLantern";

describe("내 화면에서 숨기기 기억", () => {
  it("저장값이 없거나 깨져 있으면 빈 목록 (앱이 멈추지 않음)", () => {
    expect(parseHidden(null)).toEqual([]);
    expect(parseHidden("not json")).toEqual([]);
    expect(parseHidden('{"a":1}')).toEqual([]);
    expect(parseHidden('[1, "2", -3, 4.5, 7]')).toEqual([1, 7]);
  });

  it("중복 없이 추가, 개수 제한", () => {
    expect(addHidden([1, 2], 2)).toEqual([1, 2]);
    expect(addHidden([1, 2], 3)).toEqual([1, 2, 3]);
    const many = Array.from({ length: HIDDEN_LIMIT }, (_, i) => i + 1);
    const next = addHidden(many, 9999);
    expect(next).toHaveLength(HIDDEN_LIMIT);
    expect(next.at(-1)).toBe(9999);
    expect(next[0]).toBe(2);
  });
});

describe("누른 등불 찾기", () => {
  const points = [
    { id: 1, x: 100, y: 100, visible: true },
    { id: 2, x: 120, y: 100, visible: true },
    { id: 3, x: 300, y: 300, visible: false },
  ];

  it("반경 안에서 가장 가까운 등불", () => {
    expect(pickNearest(points, 112, 100)).toBe(2);
    expect(pickNearest(points, 103, 102)).toBe(1);
  });

  it("반경 밖이거나 카메라 뒤면 못 고름", () => {
    expect(pickNearest(points, 200, 200)).toBeNull();
    expect(pickNearest(points, 300, 300)).toBeNull();
  });

  it("살짝 흔들린 건 누름, 많이 움직인 건 끌기", () => {
    expect(isTap(0, 0, 5, 5)).toBe(true);
    expect(isTap(0, 0, 20, 0)).toBe(false);
  });
});
