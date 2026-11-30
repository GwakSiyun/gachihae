import { describe, expect, it } from "vitest";
import { checkWish, hasBannedWord, hasPersonalInfo, normalizeWish, visibleLength } from "./moderation";

describe("정리", () => {
  it("공백·줄바꿈을 하나로, 보이지 않는 글자 제거", () => {
    expect(normalizeWish("  올해는\n\n  건강하게\u200b ")).toBe("올해는 건강하게");
  });
  it("이모지는 1자로 센다", () => {
    expect(visibleLength("행복👨‍👩‍👧")).toBe(3);
    // 정리해도 가족 이모지(ZWJ 결합)가 쪼개지지 않음
    expect(visibleLength(normalizeWish("행복👨‍👩‍👧"))).toBe(3);
  });
});

describe("개인정보", () => {
  it.each(["010-1234-5678", "010 1234 5678", "01012345678", "연락줘 010.1234.5678", "900101-1234567"])(
    "번호 차단: %s",
    (text) => expect(hasPersonalInfo(text)).toBe(true),
  );
  it.each(["me@example.com", "인스타 @my.account", "naver.com 에서", "https://a.b", "www.abc"])(
    "이메일·계정·링크 차단: %s",
    (text) => expect(hasPersonalInfo(text)).toBe(true),
  );
  it.each(["2027년엔 1등 하기", "몸무게 5kg 빼기", "토익 900점", "1월 1일 해 보기"])("평범한 숫자는 통과: %s", (text) =>
    expect(hasPersonalInfo(text)).toBe(false),
  );
});

describe("금지어", () => {
  it.each(["시발", "시 발", "시.발", "시1발", "ㅅㅂ", "FUCK you"])("변형도 차단: %s", (text) =>
    expect(hasBannedWord(text)).toBe(true),
  );
  it.each(["시발점에서 다시 시작", "토토로 보러 가기", "밤새 자지 말고 공부", "우리 새끼 건강하게", "미친 듯이 행복하자"])(
    "멀쩡한 말은 통과: %s",
    (text) => expect(hasBannedWord(text)).toBe(false),
  );
});

describe("checkWish", () => {
  it("통과하면 정리된 글을 돌려준다", () => {
    expect(checkWish("  가족 모두 건강하기  ")).toEqual({ ok: true, message: "가족 모두 건강하기" });
  });
  it("빈 글·40자 초과·개인정보·금지어 순으로 거절", () => {
    expect(checkWish("   ")).toEqual({ ok: false, reason: "empty" });
    expect(checkWish("가".repeat(41))).toEqual({ ok: false, reason: "too_long" });
    expect(checkWish("가".repeat(40))).toEqual({ ok: true, message: "가".repeat(40) });
    expect(checkWish("010-1234-5678 연락")).toEqual({ ok: false, reason: "personal_info" });
    expect(checkWish("병신")).toEqual({ ok: false, reason: "banned" });
  });
});
