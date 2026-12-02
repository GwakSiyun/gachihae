import { describe, expect, it } from "vitest";
import { LANTERN_COLOR_INFO, countChars, formatWishTime } from "./lanternColors";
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

describe("날린 시각 표시", () => {
  it("한국 시간 기준 (UTC 05:51 → 오후 2:51)", () => {
    expect(formatWishTime("2026-12-01T05:51:57.922Z")).toBe("12월 1일 오후 2:51");
    expect(formatWishTime("2026-12-31T15:00:00Z")).toBe("1월 1일 오전 12:00");
    expect(formatWishTime("2026-12-01T03:05:00Z")).toBe("12월 1일 오후 12:05");
  });
  it("깨진 값은 빈 글자", () => {
    expect(formatWishTime("nope")).toBe("");
  });
});
