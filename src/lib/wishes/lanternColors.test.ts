import { describe, expect, it } from "vitest";
import { LANTERN_COLOR_INFO, countChars } from "./lanternColors";
import { visibleLength } from "./moderation";
import { LANTERN_COLORS } from "./rules";

describe("등불 색 목록", () => {
  it("DB 에 허용된 색과 같은 순서·같은 값", () => {
    expect(LANTERN_COLOR_INFO.map((c) => c.id)).toEqual([...LANTERN_COLORS]);
  });
});

describe("글자 수 세기 (작성 창 안내용)", () => {
  it("서버 검사와 같은 방식 — 이모지·앞뒤 공백", () => {
    for (const text of ["새해 복", "  건강하게  ", "행복👨‍👩‍👧", "가".repeat(40)]) {
      expect(countChars(text)).toBe(visibleLength(text.trim()));
    }
  });
});
