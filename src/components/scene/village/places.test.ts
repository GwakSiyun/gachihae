import { describe, expect, it } from "vitest";
import { PLAZA, groundHeight } from "./ground";
import { BELL_PLACE, BELL_TERRACE, DECK_SIGN, PATH_UNDER_STAIRS, RESERVED_SPOTS, SKY_DECK, STEP, bellDeckPath, bellTerraceStairsBottom, deckPath, deckStairsLength, stepsFor, bellPath, deckEntranceAngle, deckEntranceLanterns, deckFencePosts, deckFenceRails, pathBetween } from "./places";

describe("소원등 광장 배치", () => {
  it("평평한 마을 안, 가운데 광장과 겹치지 않음", () => {
    expect(groundHeight(SKY_DECK.center[0], SKY_DECK.center[1])).toBe(0);
    const d = Math.hypot(SKY_DECK.center[0] - PLAZA.center[0], SKY_DECK.center[1] - PLAZA.center[1]);
    expect(d).toBeGreaterThan(SKY_DECK.radius + PLAZA.radius + 1);
    // 광장 둘레 어디나 평평한 땅 (평평한 범위는 마을 중심 기준이라 광장 둘레 점을 직접 확인)
    for (let i = 0; i < 16; i += 1) {
      const ang = (i / 16) * Math.PI * 2;
      const r = SKY_DECK.radius + 1;
      expect(groundHeight(SKY_DECK.center[0] + Math.cos(ang) * r, SKY_DECK.center[1] + Math.sin(ang) * r)).toBe(0);
    }
  });

  it("보신각 축대와 사이에 길이 지나갈 틈 (2m 이상)", () => {
    const gapX = SKY_DECK.center[0] - SKY_DECK.radius - (BELL_PLACE.center[0] + BELL_TERRACE.halfWidth);
    expect(gapX).toBeGreaterThan(2);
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

  it("입구 석등은 계단 폭 밖에 서고(계단을 막지 않음), 계단 끝보다 광장 쪽에 있음", () => {
    const ang = deckEntranceAngle();
    const stairsEnd = SKY_DECK.radius + deckStairsLength();
    for (const [x, z] of deckEntranceLanterns()) {
      const dx = x - SKY_DECK.center[0];
      const dz = z - SKY_DECK.center[1];
      const along = dx * Math.cos(ang) + dz * Math.sin(ang);
      const lateral = Math.abs(-dx * Math.sin(ang) + dz * Math.cos(ang));
      expect(lateral).toBeGreaterThan(SKY_DECK.stairsWidth / 2 + 0.4);
      expect(along).toBeLessThan(stairsEnd);
    }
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

describe("축대·계단", () => {
  it("계단 칸 수는 높이를 덮을 만큼 (한 칸 0.3m)", () => {
    expect(stepsFor(2.4)).toBe(8);
    expect(stepsFor(1.2)).toBe(4);
    expect(stepsFor(1.3)).toBe(5);
    expect(stepsFor(BELL_TERRACE.height) * STEP.height).toBeGreaterThanOrEqual(BELL_TERRACE.height);
  });

  it("보신각 축대가 보신각·석등·팻말을 모두 품음", () => {
    expect(BELL_TERRACE.halfWidth).toBeGreaterThan(BELL_PLACE.halfWidth);
    expect(BELL_TERRACE.back).toBeGreaterThan(BELL_PLACE.halfDepth);
    expect(BELL_TERRACE.front).toBeGreaterThan(BELL_PLACE.frontRow);
  });

  it("보신각 축대 전체(계단 포함)가 평평한 바닥 위, 광장과 사이에 강 틈 4m 이상", () => {
    const [bx, bz] = BELL_PLACE.center;
    for (const [x, z] of [
      [bx - BELL_TERRACE.halfWidth, bz - BELL_TERRACE.back],
      [bx + BELL_TERRACE.halfWidth, bz - BELL_TERRACE.back],
    ] as const) {
      expect(groundHeight(x, z)).toBe(0);
    }
    const stairsBottomZ = bz + bellTerraceStairsBottom();
    expect(PLAZA.center[1] - PLAZA.radius - stairsBottomZ).toBeGreaterThan(4);
  });

  it("소원등 광장 계단은 광장 쪽으로 나오고, 돌길은 계단 첫 칸 밑으로 조금(PATH_UNDER_STAIRS)만 들어감", () => {
    const path = deckPath();
    const d = Math.hypot(SKY_DECK.center[0] - PLAZA.center[0], SKY_DECK.center[1] - PLAZA.center[1]);
    expect(path.length).toBeCloseTo(d - PLAZA.radius - SKY_DECK.radius - deckStairsLength() + PATH_UNDER_STAIRS);
    expect(PATH_UNDER_STAIRS).toBeLessThan(STEP.depth); // 첫 칸 밑에만 (두 번째 칸까지 안 들어감)
    expect(path.length).toBeGreaterThan(1);
  });

  it("보신각 축대·계단과 소원등 광장이 겹치지 않음", () => {
    const [bx, bz] = BELL_PLACE.center;
    const [cx, cz] = SKY_DECK.center;
    const gapTo = (x0: number, x1: number, z0: number, z1: number): number =>
      Math.hypot(cx - Math.max(x0, Math.min(cx, x1)), cz - Math.max(z0, Math.min(cz, z1)));
    // 축대 몸통
    expect(gapTo(bx - BELL_TERRACE.halfWidth, bx + BELL_TERRACE.halfWidth, bz - BELL_TERRACE.back, bz + BELL_TERRACE.front)).toBeGreaterThan(
      SKY_DECK.radius + 0.5,
    );
    // 축대 앞 계단
    const half = BELL_TERRACE.stairsWidth / 2;
    expect(gapTo(bx - half, bx + half, bz + BELL_TERRACE.front, bz + bellTerraceStairsBottom())).toBeGreaterThan(SKY_DECK.radius + 0.5);
  });

  it("소원등 광장 계단은 광장 쪽(왼쪽 앞)을 향함 — 보신각 쪽이 아님", () => {
    const a = deckEntranceAngle();
    expect(Math.cos(a)).toBeLessThan(0); // -x 쪽
    expect(Math.sin(a)).toBeGreaterThan(0); // +z(앞) 쪽
  });
});

describe("소원등 광장 울타리 가로대", () => {
  const posts = deckFencePosts(18, 0.45);
  const rails = deckFenceRails(posts);

  it("기둥 사이마다 하나씩, 입구 틈 하나만 비움 (가로대 = 기둥 수 - 1)", () => {
    expect(rails).toHaveLength(posts.length - 1);
  });

  it("가로대 길이는 모두 이웃 기둥 간격과 같음 (입구를 가로지르는 긴 가로대 없음)", () => {
    const first = rails[0]?.length ?? 0;
    for (const r of rails) expect(r.length).toBeCloseTo(first);
  });

  it("어떤 가로대도 입구 방향을 지나지 않음", () => {
    const entrance = deckEntranceAngle();
    for (const r of rails) {
      const a = Math.atan2(r.center[1] - SKY_DECK.center[1], r.center[0] - SKY_DECK.center[0]);
      const diff = Math.abs(Math.atan2(Math.sin(a - entrance), Math.cos(a - entrance)));
      expect(diff).toBeGreaterThan(0.45);
    }
  });
});

describe("보신각 ↔ 소원등 광장 돌길", () => {
  it("보신각 계단 아래에서 소원등 광장 계단 아래까지, 강을 건너지 않음", async () => {
    const { distanceToRiver, RIVER_WIDTH, segmentEnds } = await import("./riverLayout");
    const p = bellDeckPath();
    const [a, b] = segmentEnds(p);
    expect(a[1]).toBeCloseTo(BELL_PLACE.center[1] + bellTerraceStairsBottom() - PATH_UNDER_STAIRS, 6);
    expect(Math.hypot(b[0] - SKY_DECK.center[0], b[1] - SKY_DECK.center[1])).toBeCloseTo(
      SKY_DECK.radius + deckStairsLength() - PATH_UNDER_STAIRS,
      6,
    );
    for (let i = 0; i <= 20; i += 1) {
      const t = i / 20;
      expect(distanceToRiver(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)).toBeGreaterThan(RIVER_WIDTH / 2 + 0.5);
    }
  });

  it("팻말이 새 길을 막지 않음 (1.5m 이상)", async () => {
    const { segmentEnds } = await import("./riverLayout");
    const [a, b] = segmentEnds(bellDeckPath());
    const [x, z] = DECK_SIGN.position;
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    expect(Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t))).toBeGreaterThan(1.5);
  });
});
