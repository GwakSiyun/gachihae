import { describe, expect, it } from "vitest";
import { NICKNAME_ADJECTIVES, NICKNAME_NOUNS, nicknameForClient, pickNickname } from "./nickname";

const hashA = "3f9a1c0e7b2d4a6f8e1c3b5d7f9a0c2e4b6d8f0a1c3e5b7d9f1a3c5e7b9d1f3a";
const hashB = "c0ffee00deadbeef0123456789abcdef0123456789abcdef0123456789abcdef";

describe("기기별 고정 닉네임", () => {
  it("같은 기기(같은 판별값)는 늘 같은 닉네임", () => {
    expect(nicknameForClient(hashA)).toBe(nicknameForClient(hashA));
  });

  it("형용사 + 낱말 목록 안에서만 나옴", () => {
    for (const hash of [hashA, hashB]) {
      const [adjective, noun] = nicknameForClient(hash).split(" ");
      expect(NICKNAME_ADJECTIVES).toContain(adjective);
      expect(NICKNAME_NOUNS).toContain(noun);
    }
  });

  it("판별값이 다르면 닉네임도 달라질 수 있음", () => {
    expect(nicknameForClient(hashA)).not.toBe(nicknameForClient(hashB));
  });

  it("판별값이 이상해도 멈추지 않고 첫 조합", () => {
    const first = pickNickname(() => 0);
    expect(nicknameForClient("")).toBe(first);
    expect(nicknameForClient("not-hex-not-hex-")).toBe(first);
  });
});
