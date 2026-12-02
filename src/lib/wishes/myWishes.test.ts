import { describe, expect, it } from "vitest";
import { HIDDEN_LIMIT } from "./hiddenWishes";
import { mergeIds, removeId } from "./myWishes";

describe("이 기기의 내 소원 번호", () => {
  it("서버 목록을 중복 없이 합침", () => {
    expect(mergeIds([1, 2], [2, 3, 4])).toEqual([1, 2, 3, 4]);
    expect(mergeIds([], [])).toEqual([]);
  });

  it("지운 번호는 빠짐", () => {
    expect(removeId([1, 2, 3], 2)).toEqual([1, 3]);
    expect(removeId([1], 9)).toEqual([1]);
  });

  it("너무 많이 쌓이지 않음", () => {
    const many = Array.from({ length: HIDDEN_LIMIT + 10 }, (_, i) => i + 1);
    expect(mergeIds([], many)).toHaveLength(HIDDEN_LIMIT);
  });
});
