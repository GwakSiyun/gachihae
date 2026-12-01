import { describe, expect, it } from "vitest";
import { FLAT_RADIUS, PLAZA, groundHeight } from "./ground";
import { BELL_PLACE, RESERVED_SPOTS, SKY_DECK, bellPath, deckEntranceAngle, deckEntranceLanterns, deckFencePosts, pathBetween } from "./places";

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

describe("보신각 배치", () => {
  const [bx, bz] = BELL_PLACE.center;
  const corners: [number, number][] = [
    [bx - BELL_PLACE.halfWidth, bz - BELL_PLACE.halfDepth],
    [bx + BELL_PLACE.halfWidth, bz - BELL_PLACE.halfDepth],
    [bx - BELL_PLACE.halfWidth, bz + BELL_PLACE.frontRow],
    [bx + BELL_PLACE.halfWidth, bz + BELL_PLACE.frontRow],
  ];

  it("기단·계단·석등 줄 전체가 평평한 마을 안", () => {
    for (const [x, z] of corners) expect(groundHeight(x, z)).toBe(0);
  });

  it("소원등 광장과 겹치지 않음 (보신각 사각형 ~ 광장 원 사이 0.5m 이상)", () => {
    const [cx, cz] = SKY_DECK.center;
    const nx = Math.max(bx - BELL_PLACE.halfWidth, Math.min(cx, bx + BELL_PLACE.halfWidth));
    const nz = Math.max(bz - BELL_PLACE.halfDepth, Math.min(cz, bz + BELL_PLACE.frontRow));
    expect(Math.hypot(cx - nx, cz - nz)).toBeGreaterThan(SKY_DECK.radius + 0.5);
  });

  it("가운데 광장과 겹치지 않고, 계단까지 돌길이 이어짐", () => {
    const front = bz + BELL_PLACE.frontRow;
    expect(PLAZA.center[1] - PLAZA.radius).toBeGreaterThan(front);
    const path = bellPath();
    expect(path.length).toBeGreaterThan(1);
  });
});

describe("콘셉트 이미지 배치 (위에서 본 지도)", () => {
  it("돌 광장은 맨 앞 가운데, 보신각은 맨 뒤 정가운데", () => {
    expect(PLAZA.center[0]).toBe(0);
    expect(BELL_PLACE.center[0]).toBe(0);
    expect(BELL_PLACE.center[1]).toBeLessThan(SKY_DECK.center[1]);
    expect(PLAZA.center[1]).toBeGreaterThan(SKY_DECK.center[1]);
  });

  it("소원등 날리기는 오른쪽 가운데 (광장과 보신각 사이 높이)", () => {
    expect(SKY_DECK.center[0]).toBeGreaterThan(PLAZA.radius);
    expect(SKY_DECK.center[1]).toBeLessThan(PLAZA.center[1]);
    expect(SKY_DECK.center[1]).toBeGreaterThan(BELL_PLACE.center[1] + BELL_PLACE.frontRow);
  });

  it("광장과 보신각 사이에 강이 지나갈 틈(4m 이상)", () => {
    const gap = PLAZA.center[1] - PLAZA.radius - (BELL_PLACE.center[1] + BELL_PLACE.frontRow);
    expect(gap).toBeGreaterThan(4);
  });

  it("부적 상점·떡국 자리는 왼쪽 앞·오른쪽 앞, 다른 장소와 겹치지 않음", () => {
    expect(RESERVED_SPOTS.charmShop[0]).toBeLessThan(-PLAZA.radius);
    expect(RESERVED_SPOTS.foodStall[0]).toBeGreaterThan(PLAZA.radius);
    for (const [x, z] of [RESERVED_SPOTS.charmShop, RESERVED_SPOTS.foodStall]) {
      expect(Math.hypot(x - PLAZA.center[0], z - PLAZA.center[1])).toBeGreaterThan(PLAZA.radius + 2);
      expect(Math.hypot(x - SKY_DECK.center[0], z - SKY_DECK.center[1])).toBeGreaterThan(SKY_DECK.radius + 2);
      expect(groundHeight(x, z)).toBe(0);
    }
  });
});
