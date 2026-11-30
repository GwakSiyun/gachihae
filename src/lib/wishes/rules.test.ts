import { describe, expect, it } from "vitest";
import { checkWish } from "./moderation";
import { NICKNAME_ADJECTIVES, NICKNAME_NOUNS, pickNickname } from "./nickname";
import { rateLimitMessage } from "./rules";

describe("도배 제한", () => {
  const ok = { clientLast30s: 0, clientLastHour: 0, ipLastHour: 0 };
  it("처음이면 통과", () => expect(rateLimitMessage(ok)).toBeNull());
  it("30초 안에 또", () => expect(rateLimitMessage({ ...ok, clientLast30s: 1 })).toContain("30초"));
  it("한 시간 5개", () => {
    expect(rateLimitMessage({ ...ok, clientLastHour: 4 })).toBeNull();
    expect(rateLimitMessage({ ...ok, clientLastHour: 5 })).toContain("5개");
  });
  it("같은 IP 20개", () => {
    expect(rateLimitMessage({ ...ok, ipLastHour: 19 })).toBeNull();
    expect(rateLimitMessage({ ...ok, ipLastHour: 20 })).not.toBeNull();
  });
});

describe("닉네임", () => {
  it("형용사 + 낱말, 양 끝 값도 범위 안", () => {
    expect(pickNickname(() => 0)).toBe(`${NICKNAME_ADJECTIVES[0]} ${NICKNAME_NOUNS[0]}`);
    expect(pickNickname(() => 0.9999)).toBe(`${NICKNAME_ADJECTIVES.at(-1)} ${NICKNAME_NOUNS.at(-1)}`);
  });
  it("모든 조합이 20자 이하·금지어 아님 (DB 제약·검사와 충돌 없음)", () => {
    for (const a of NICKNAME_ADJECTIVES) {
      for (const n of NICKNAME_NOUNS) {
        const name = `${a} ${n}`;
        expect(name.length).toBeLessThanOrEqual(20);
        expect(checkWish(name).ok).toBe(true);
      }
    }
  });
});
