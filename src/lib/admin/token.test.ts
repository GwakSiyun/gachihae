import { describe, expect, it } from "vitest";
import { ADMIN_SESSION_SECONDS, createAdminToken, safeEqual, verifyAdminToken } from "./token";

const secret = "test-secret-0123456789";
const now = 1_800_000_000;

describe("관리자 로그인 토큰", () => {
  it("방금 만든 토큰은 통과", () => {
    expect(verifyAdminToken(createAdminToken(now, secret), now + 10, secret)).toBe(true);
  });

  it("12시간 지나면 만료", () => {
    const t = createAdminToken(now, secret);
    expect(verifyAdminToken(t, now + ADMIN_SESSION_SECONDS - 1, secret)).toBe(true);
    expect(verifyAdminToken(t, now + ADMIN_SESSION_SECONDS, secret)).toBe(false);
  });

  it("만료시각을 고치거나 다른 비밀값으로 만든 토큰은 거절", () => {
    const t = createAdminToken(now, secret);
    const [, sig] = t.split(".");
    expect(verifyAdminToken(`${now + 999999}.${sig}`, now, secret)).toBe(false);
    expect(verifyAdminToken(createAdminToken(now, "other-secret"), now, secret)).toBe(false);
  });

  it("빈 값·이상한 모양은 거절", () => {
    for (const bad of [undefined, "", "abc", ".x", "12.", "x.y"]) expect(verifyAdminToken(bad, now, secret)).toBe(false);
  });
});

describe("비밀번호 비교", () => {
  it("같을 때만 true, 길이가 달라도 안전하게 false", () => {
    expect(safeEqual("correct horse", "correct horse")).toBe(true);
    expect(safeEqual("correct horse", "correct hors")).toBe(false);
    expect(safeEqual("", "x")).toBe(false);
  });
});
