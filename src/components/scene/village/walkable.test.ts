import { describe, expect, it } from "vitest";
import { placeTrees } from "./decorLayout";
import { BELL_PLACE, BELL_TERRACE, SKY_DECK, deckEntranceAngle, deckPath } from "./places";
import { bridge, segmentEnds } from "./riverLayout";
import { WALK, moveCharacter, spawnPosition, walkHeight, type WalkPosition } from "./walkable";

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
  it("돌 광장에서 시작, 발 높이 0", () => {
    const s = spawnPosition();
    expect(s.y).toBe(0);
    expect(walkHeight(s.x, s.z)).toBe(0);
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
