import { describe, expect, it } from "vitest";
import { CHARMS_PER_KIND, CHARM_KINDS, allCharmImageSrcs, charmImageSrc, pickCharm } from "./charms";

describe("부적 뽑기", () => {
  it("종류는 건강·연애·취업·재물 4가지", () => {
    expect(CHARM_KINDS.map((k) => k.label)).toEqual(["건강", "연애", "취업", "재물"]);
  });

  it("화면용 이미지는 가벼운 webp 주소, 전체 16장 목록", () => {
    expect(charmImageSrc({ kind: "health", number: 2 })).toBe("/charms/health_2.webp");
    expect(allCharmImageSrcs()).toHaveLength(16);
  });

  it("난수 0 은 1번, 1 에 가까우면 마지막 번호", () => {
    expect(pickCharm("love", () => 0).number).toBe(1);
    expect(pickCharm("love", () => 0.999999).number).toBe(CHARMS_PER_KIND);
  });

  it("다시 뽑을 땐 방금 나온 장을 빼고 모든 나머지가 나올 수 있음", () => {
    const seen = new Set<number>();
    for (let i = 0; i < 100; i++) {
      const n = pickCharm("wealth", () => i / 100, 3).number;
      expect(n).not.toBe(3);
      seen.add(n);
    }
    expect([...seen].sort()).toEqual([1, 2, 4]);
  });
});
