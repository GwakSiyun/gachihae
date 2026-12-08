import { describe, expect, it } from "vitest";
import { placeTrees } from "./decorLayout";
import { BELL_PLACE, BELL_TERRACE, CHARM_SHOP, SKY_DECK, STEP, deckEntranceAngle, deckPath, deckStairsLength, charmShopFrontX } from "./places";
import { bridge, deckStoneBridge, segmentEnds } from "./riverLayout";
import { WALK, moveCharacter, spawnPosition, stairStepHeight, walkHeight, type WalkPosition } from "./walkable";

/** from 에서 목표 점까지 똑바로 걸어 보기 (작은 걸음으로) */
function walkTo(from: WalkPosition, tx: number, tz: number, maxSteps = 4000): WalkPosition {
  let pos = from;
  for (let i = 0; i < maxSteps; i += 1) {
    const dx = tx - pos.x;
    const dz = tz - pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.05) break;
    const step = Math.min(0.08, d);
    pos = moveCharacter(pos, (dx / d) * step, (dz / d) * step);
  }
  return pos;
}

const near = (p: WalkPosition, x: number, z: number, tol = 0.15): boolean => Math.hypot(p.x - x, p.z - z) < tol;

describe("높이 지도", () => {
  it("돌 광장에서 시작, 발은 돌판 윗면 위 (묻히지 않게)", () => {
    const s = spawnPosition();
    expect(s.y).toBeCloseTo(0.125, 6);
    expect(walkHeight(s.x, s.z)).toBeCloseTo(0.125, 6);
  });

  it("강물 위는 못 서고, 아치 다리 가운데는 볼록하게 높음", () => {
    const b = bridge();
    expect(walkHeight(b.center[0] + 3, b.center[1])).toBeNull(); // 다리 옆 물
    const top = walkHeight(b.center[0], b.center[1]);
    expect(top).not.toBeNull();
    expect(top ?? 0).toBeGreaterThan(0.9);
  });

  it("보신각 축대 위 2.4m, 소원등 광장 위 1.2m", () => {
    const [bx, bz] = BELL_PLACE.center;
    expect(walkHeight(bx - 6, bz + 6)).toBe(BELL_TERRACE.height);
    expect(walkHeight(SKY_DECK.center[0], SKY_DECK.center[1])).toBe(SKY_DECK.height);
  });

  it("마을 밖 눈 언덕과 나무 기둥은 못 섬", () => {
    expect(walkHeight(0, 20)).toBeNull();
    const tree = placeTrees(7)[0];
    expect(walkHeight(tree.x, tree.z)).toBeNull();
  });
});

describe("걷기", () => {
  it("광장 → 돌길 → 아치 다리 → 축대 계단 → 보신각 축대 위까지 걸어 올라감", () => {
    const [bx, bz] = BELL_PLACE.center;
    const goal: [number, number] = [bx, bz + BELL_TERRACE.front - 0.5];
    const end = walkTo(spawnPosition(), goal[0], goal[1]);
    expect(near(end, goal[0], goal[1])).toBe(true);
    expect(end.y).toBe(BELL_TERRACE.height);
  });

  it("광장 → 돌다리 → 계단 → 소원등 광장 위까지", () => {
    const [, deckEnd] = segmentEnds(deckPath());
    let pos = walkTo(spawnPosition(), deckEnd[0], deckEnd[1]);
    expect(near(pos, deckEnd[0], deckEnd[1])).toBe(true);
    pos = walkTo(pos, SKY_DECK.center[0], SKY_DECK.center[1]);
    expect(near(pos, SKY_DECK.center[0], SKY_DECK.center[1])).toBe(true);
    expect(pos.y).toBe(SKY_DECK.height);
  });

  it("축대 벽은 못 기어오름 (옆에서 정면으로 걸어가면 벽 앞에서 멈춤)", () => {
    const [bx, bz] = BELL_PLACE.center;
    const start = { x: bx + BELL_TERRACE.halfWidth + 2, z: bz, y: 0 };
    expect(walkHeight(start.x, start.z)).toBe(0);
    const end = walkTo(start, bx, bz, 300);
    expect(end.y).toBe(0);
    expect(end.x).toBeGreaterThan(bx + BELL_TERRACE.halfWidth - 0.01);
  });

  it("축대 위에서 뛰어내리지 못함", () => {
    const [bx, bz] = BELL_PLACE.center;
    const top = { x: bx + BELL_TERRACE.halfWidth - 1, z: bz, y: BELL_TERRACE.height };
    const end = walkTo(top, bx + BELL_TERRACE.halfWidth + 3, bz, 300);
    expect(end.y).toBe(BELL_TERRACE.height);
  });

  it("소원등 광장은 울타리 입구로만 — 울타리 쪽으로 나가려 하면 막힘", () => {
    const a = deckEntranceAngle() + Math.PI; // 입구 반대쪽
    const out = { x: SKY_DECK.center[0] + Math.cos(a) * (SKY_DECK.radius + 1.5), z: SKY_DECK.center[1] + Math.sin(a) * (SKY_DECK.radius + 1.5) };
    const end = walkTo({ x: SKY_DECK.center[0], z: SKY_DECK.center[1], y: SKY_DECK.height }, out.x, out.z, 300);
    expect(end.y).toBe(SKY_DECK.height);
  });

  it("벽에 비스듬히 부딪히면 벽을 따라 미끄러짐", () => {
    const [bx, bz] = BELL_PLACE.center;
    // 축대 오른쪽 벽 바로 옆에서 벽 쪽(-x)과 앞(+z)으로 비스듬히
    const start = { x: bx + BELL_TERRACE.halfWidth + WALK.characterRadius + 0.05, z: bz - 2, y: 0 };
    const end = moveCharacter(start, -0.5, 0.5);
    expect(end.z).toBeGreaterThan(start.z + 0.4);
    expect(end.y).toBe(0);
  });

  it("크게 한 번에 움직여도 벽을 뚫지 않음", () => {
    const [bx, bz] = BELL_PLACE.center;
    const start = { x: bx + BELL_TERRACE.halfWidth + 2, z: bz, y: 0 };
    const end = moveCharacter(start, -10, 0);
    expect(end.y).toBe(0);
    expect(end.x).toBeGreaterThan(bx + BELL_TERRACE.halfWidth);
  });
});

describe("다리 위 걸을 수 있는 폭", () => {
  it("돌다리는 몸이 돌턱 안쪽에 다 들어가는 폭만", () => {
    const b = deckStoneBridge();
    const across = (d: number): [number, number] => [b.center[0] + Math.cos(b.rotationY) * d, b.center[1] - Math.sin(b.rotationY) * d];
    expect(walkHeight(...across(0))).not.toBeNull();
    expect(walkHeight(...across(0.7))).toBeNull(); // 가운데에서 0.7 = 몸이 돌턱에 걸침
  });

  it("비스듬한 돌다리 가장자리를 따라 걸어도 버벅이지 않고 앞으로 나아감", () => {
    const b = deckStoneBridge();
    const [a, c] = segmentEnds(b);
    // 다리 방향으로 걷되 살짝 가장자리 쪽(옆)으로 밀면서
    const dirX = (c[0] - a[0]) / b.length;
    const dirZ = (c[1] - a[1]) / b.length;
    const sideX = Math.cos(b.rotationY);
    const sideZ = -Math.sin(b.rotationY);
    let pos = { x: b.center[0] - dirX * 1.2, z: b.center[1] - dirZ * 1.2, y: walkHeight(b.center[0] - dirX * 1.2, b.center[1] - dirZ * 1.2) ?? 0 };
    let prevAlong = -Infinity;
    for (let i = 0; i < 20; i += 1) {
      pos = moveCharacter(pos, (dirX + sideX * 0.6) * 0.1, (dirZ + sideZ * 0.6) * 0.1);
      const along = (pos.x - b.center[0]) * dirX + (pos.z - b.center[1]) * dirZ;
      expect(along).toBeGreaterThan(prevAlong - 1e-9); // 뒤로 밀리거나 제자리 지그재그 없이
      prevAlong = along;
    }
    expect(prevAlong).toBeGreaterThan(0);
  });
});

describe("계단", () => {
  it("디딤돌마다 실제 높이 (발이 디딤돌에 묻히지 않게)", () => {
    // 축대 2.4 = 8칸 — 맨 윗단 바로 바깥 칸은 2.4, 맨 아랫단은 0.3
    expect(stairStepHeight(2.4, 0.1)).toBeCloseTo(2.4, 6);
    expect(stairStepHeight(2.4, STEP.depth * 7 + 0.1)).toBeCloseTo(0.3, 6);
    expect(stairStepHeight(1.2, STEP.depth + 0.1)).toBeCloseTo(0.9, 6);
  });

  it("보신각 계단 가운데는 디딤돌 높이, 옆 난간 자리는 막힘", () => {
    const [bx, bz] = BELL_PLACE.center;
    const z = bz + BELL_TERRACE.front + STEP.depth * 3 + 0.2;
    expect(walkHeight(bx, z)).toBeCloseTo(stairStepHeight(BELL_TERRACE.height, STEP.depth * 3 + 0.2), 6);
    expect(walkHeight(bx + BELL_TERRACE.stairsWidth / 2 + 0.1, z)).toBeNull();
  });

  it("소원등 광장 계단 양옆으로 빠져나갈 수 없음", () => {
    const a = deckEntranceAngle();
    const along = SKY_DECK.radius - 0.1 + deckStairsLength() * 0.6;
    const side = SKY_DECK.stairsWidth / 2 + 0.1;
    for (const sign of [-1, 1]) {
      const x = SKY_DECK.center[0] + Math.cos(a) * along - Math.sin(a) * side * sign;
      const z = SKY_DECK.center[1] + Math.sin(a) * along + Math.cos(a) * side * sign;
      expect(walkHeight(x, z)).toBeNull();
    }
  });
});

describe("다리 옆 틈", () => {
  it("돌다리 끝 옆(돌턱 바깥 땅)에는 못 서서 끼지 않음", () => {
    const b = deckStoneBridge();
    const [, end] = segmentEnds(b);
    const sideX = Math.cos(b.rotationY);
    const sideZ = -Math.sin(b.rotationY);
    for (const sign of [-1, 1]) {
      expect(walkHeight(end[0] + sideX * 1.1 * sign, end[1] + sideZ * 1.1 * sign)).toBeNull();
    }
  });

  it("아치 다리 난간 옆도 막힘", () => {
    const b = bridge();
    expect(walkHeight(b.center[0] + 1.3, b.center[1] + b.length / 2 - 0.2)).toBeNull();
  });
});

describe("종각 마루", () => {
  it("축대 위에서 종각 계단 5칸을 걸어 올라 마루(축대 + 1.9m)까지", () => {
    const [bx, bz] = BELL_PLACE.center;
    const start = { x: bx, z: bz + 6.6, y: BELL_TERRACE.height };
    const end = walkTo(start, bx, bz + 2.2);
    expect(near(end, bx, bz + 2.2)).toBe(true);
    expect(end.y).toBeCloseTo(BELL_TERRACE.height + 1.9, 6);
  });

  it("마루 위 종·기둥에는 못 서고, 옆 난간 너머로 못 나감", () => {
    const [bx, bz] = BELL_PLACE.center;
    expect(walkHeight(bx, bz)).toBeNull(); // 종
    expect(walkHeight(bx + 2.9, bz + 2.1)).toBeNull(); // 기둥
    const top = { x: bx + 3, z: bz, y: BELL_TERRACE.height + 1.9 };
    const end = walkTo(top, bx + 8, bz, 300);
    expect(end.y).toBeCloseTo(BELL_TERRACE.height + 1.9, 6);
  });
});

describe("부적 상점", () => {
  it("몸통·카운터 안에는 못 서고, 카운터 앞은 설 수 있음", () => {
    const [sx, sz] = CHARM_SHOP.center;
    expect(walkHeight(sx, sz)).toBeNull(); // 가게 안
    expect(walkHeight(charmShopFrontX() - 0.2, sz)).toBeNull(); // 카운터
    expect(walkHeight(charmShopFrontX() + 0.8, sz)).not.toBeNull();
  });

  it("돌 광장 가운데에서 똑바로 걸어 카운터 앞까지 가고, 더 가면 가게를 뚫지 못함", () => {
    const [sx, sz] = CHARM_SHOP.center;
    const front = walkTo(spawnPosition(), charmShopFrontX() + 1, sz);
    expect(near(front, charmShopFrontX() + 1, sz, 0.3)).toBe(true);
    const into = walkTo(front, sx, sz, 300);
    expect(into.x).toBeGreaterThan(charmShopFrontX());
  });
});

describe("포장마차", () => {
  it("몸통·카운터 안에는 못 서고, 광장 가운데에서 똑바로 걸어 카운터 앞까지 감", async () => {
    const { FOOD_STALL, foodStallFrontX } = await import("./places");
    const [sx, sz] = FOOD_STALL.center;
    expect(walkHeight(sx, sz)).toBeNull();
    expect(walkHeight(foodStallFrontX() + 0.2, sz)).toBeNull();
    const front = walkTo(spawnPosition(), foodStallFrontX() - 1, sz);
    expect(near(front, foodStallFrontX() - 1, sz, 0.3)).toBe(true);
    const into = walkTo(front, sx, sz, 300);
    expect(into.x).toBeLessThan(foodStallFrontX());
  });
});
