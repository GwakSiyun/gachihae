import { describe, expect, it } from "vitest";
import { FLAT_RADIUS, PLAZA, groundHeight } from "./ground";
import { SKY_DECK, deckEntranceAngle, deckEntranceLanterns, deckFencePosts, pathBetween } from "./places";

describe("소원등 광장 배치", () => {
  it("평평한 마을 안, 가운데 광장과 겹치지 않음", () => {
    expect(groundHeight(SKY_DECK.center[0], SKY_DECK.center[1])).toBe(0);
    const d = Math.hypot(SKY_DECK.center[0] - PLAZA.center[0], SKY_DECK.center[1] - PLAZA.center[1]);
    expect(d).toBeGreaterThan(SKY_DECK.radius + PLAZA.radius + 1);
    expect(d + SKY_DECK.radius).toBeLessThan(FLAT_RADIUS);
  });

  it("돌길은 두 원의 가장자리 사이만큼 (안쪽으로 파고들지 않음)", () => {
    const path = pathBetween(PLAZA.center, PLAZA.radius, SKY_DECK.center, SKY_DECK.radius);
    const d = Math.hypot(SKY_DECK.center[0] - PLAZA.center[0], SKY_DECK.center[1] - PLAZA.center[1]);
    expect(path.length).toBeCloseTo(d - PLAZA.radius - SKY_DECK.radius);
    expect(path.length).toBeGreaterThan(0.5);
  });

  it("울타리는 입구(광장 쪽)를 비우고, 기둥은 모두 광장 둘레 위", () => {
    const posts = deckFencePosts(16, 0.5);
    expect(posts.length).toBeLessThan(16);
    expect(posts.length).toBeGreaterThan(10);
    const entrance = deckEntranceAngle();
    for (const [x, z] of posts) {
      const a = Math.atan2(z - SKY_DECK.center[1], x - SKY_DECK.center[0]);
      const diff = Math.abs(Math.atan2(Math.sin(a - entrance), Math.cos(a - entrance)));
      expect(diff).toBeGreaterThanOrEqual(0.5);
      expect(Math.hypot(x - SKY_DECK.center[0], z - SKY_DECK.center[1])).toBeCloseTo(SKY_DECK.radius - 0.2);
    }
  });

  it("입구 석등 두 개는 광장 바깥, 서로 떨어져 길 양옆", () => {
    const [a, b] = deckEntranceLanterns();
    for (const [x, z] of [a, b]) {
      expect(Math.hypot(x - SKY_DECK.center[0], z - SKY_DECK.center[1])).toBeGreaterThan(SKY_DECK.radius);
    }
    expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(2);
  });
});
