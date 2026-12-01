import { describe, expect, it } from "vitest";
import { PLAZA, groundHeight } from "./ground";
import { BELL_PLACE, BELL_TERRACE, DECK_SIGN, RESERVED_SPOTS, SKY_DECK, bellTerraceStairsBottom, deckEntranceAngle, deckEntranceLanterns, deckStairsLength } from "./places";
import {
  RIVER_BANK,
  RIVER_CURVE,
  RIVER_PATH,
  RIVER_WIDTH,
  bellPathAroundBridge,
  bridge,
  bridgeArchY,
  deckPathAroundStream,
  deckStoneBridge,
  distanceToRiver,
  segmentEnds,
  riverZAt,
} from "./riverLayout";

const half = RIVER_WIDTH / 2 + RIVER_BANK;

describe("강 배치", () => {
  it("돌 광장과 겹치지 않음", () => {
    expect(distanceToRiver(PLAZA.center[0], PLAZA.center[1]) - PLAZA.radius).toBeGreaterThan(half);
  });

  it("보신각 축대·계단보다 앞(카메라 쪽)을 지나 겹치지 않음", () => {
    const stairsBottom = BELL_PLACE.center[1] + bellTerraceStairsBottom();
    for (let x = -BELL_TERRACE.halfWidth; x <= BELL_TERRACE.halfWidth; x += 0.5) {
      const z = riverZAt(BELL_PLACE.center[0] + x);
      if (z !== null) expect(z - half).toBeGreaterThan(stairsBottom);
    }
  });

  it("소원등 광장 석등·축대에 물이 닿지 않음", () => {
    for (const [x, z] of deckEntranceLanterns()) expect(distanceToRiver(x, z)).toBeGreaterThan(half + 0.3);
    expect(distanceToRiver(SKY_DECK.center[0], SKY_DECK.center[1])).toBeGreaterThan(SKY_DECK.radius + half);
  });

  it("소원등 광장 계단(네 모서리)에 물이 닿지 않음", () => {
    const a = deckEntranceAngle();
    const dir: [number, number] = [Math.cos(a), Math.sin(a)];
    const side: [number, number] = [-dir[1], dir[0]];
    const w = SKY_DECK.stairsWidth / 2;
    for (const r of [SKY_DECK.radius, SKY_DECK.radius + deckStairsLength()]) {
      for (const s of [-w, w]) {
        const x = SKY_DECK.center[0] + dir[0] * r + side[0] * s;
        const z = SKY_DECK.center[1] + dir[1] * r + side[1] * s;
        expect(distanceToRiver(x, z)).toBeGreaterThan(half + 0.2);
      }
    }
  });

  it("마을 안쪽 강은 평평한 바닥 위, 양 끝은 마을 밖 언덕 속으로", () => {
    for (const [x, z] of RIVER_PATH.slice(2, -1)) expect(groundHeight(x, z)).toBe(0);
    const first = RIVER_PATH[0];
    const last = RIVER_PATH[RIVER_PATH.length - 1];
    if (first) expect(groundHeight(first[0], first[1])).toBeGreaterThan(0);
    if (last) expect(groundHeight(last[0], last[1])).toBeGreaterThan(0);
    // 시작점은 왼쪽 뒤
    if (first) {
      expect(first[0]).toBeLessThan(-20);
      expect(first[1]).toBeLessThan(BELL_PLACE.center[1]);
    }
  });

  it("소원등 날리기 팻말은 강 밖 눈 바닥 (판 폭까지 물에서 0.3m 이상)", () => {
    const [x, z] = DECK_SIGN.position;
    expect(distanceToRiver(x, z)).toBeGreaterThan(half + DECK_SIGN.halfWidth + 0.3);
    expect(Math.hypot(x - SKY_DECK.center[0], z - SKY_DECK.center[1])).toBeGreaterThan(SKY_DECK.radius + DECK_SIGN.halfWidth);
  });

  it("강은 부드러운 곡선 — 이웃한 짧은 마디끼리 방향이 크게 꺾이지 않음 (20° 미만)", () => {
    expect(RIVER_CURVE.length).toBeGreaterThan(RIVER_PATH.length * 5);
    for (let i = 1; i < RIVER_CURVE.length - 1; i++) {
      const a = RIVER_CURVE[i - 1];
      const b = RIVER_CURVE[i];
      const c = RIVER_CURVE[i + 1];
      if (!a || !b || !c) continue;
      const h1 = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const h2 = Math.atan2(c[1] - b[1], c[0] - b[0]);
      const turn = Math.abs(Math.atan2(Math.sin(h2 - h1), Math.cos(h2 - h1)));
      expect(turn).toBeLessThan((20 * Math.PI) / 180);
    }
  });

  it("부적 상점·떡국 자리에 물이 닿지 않음", () => {
    for (const [x, z] of [RESERVED_SPOTS.charmShop, RESERVED_SPOTS.foodStall]) expect(distanceToRiver(x, z)).toBeGreaterThan(half + 2);
  });
});

describe("다리", () => {
  it("돌길 위(보신각 중심 x)에서 강을 건너고, 강 폭보다 길다", () => {
    const b = bridge();
    expect(b.center[0]).toBe(BELL_PLACE.center[0]);
    expect(b.length).toBeGreaterThan(RIVER_WIDTH + RIVER_BANK * 2);
  });

  it("돌길 두 토막은 물에 닿지 않고, 다리 양 끝에 맞닿음", () => {
    const b = bridge();
    const [near, far] = bellPathAroundBridge();
    // 가까운 토막 끝 = 다리 앞끝, 먼 토막 시작 = 다리 뒤끝
    expect(near.center[1] - near.length / 2).toBeCloseTo(b.center[1] + b.length / 2);
    expect(far.center[1] + far.length / 2).toBeCloseTo(b.center[1] - b.length / 2);
    for (const seg of [near, far]) {
      for (const z of [seg.center[1] - seg.length / 2, seg.center[1] + seg.length / 2]) {
        expect(distanceToRiver(seg.center[0], z)).toBeGreaterThan(half - 0.01);
      }
      expect(seg.length).toBeGreaterThan(0.5);
    }
  });

  it("아치는 가운데가 가장 높고 양 끝은 바닥", () => {
    expect(bridgeArchY(0, 0.8)).toBeCloseTo(0.8);
    expect(bridgeArchY(1, 0.8)).toBeCloseTo(0);
    expect(bridgeArchY(-1, 0.8)).toBeCloseTo(0);
  });
});

describe("소원등 광장 돌다리", () => {
  it("돌다리는 강 위(가운데 선 근처), 강 폭보다 김", () => {
    const b = deckStoneBridge();
    expect(distanceToRiver(b.center[0], b.center[1])).toBeLessThan(0.3);
    expect(b.length).toBeGreaterThan(RIVER_WIDTH + RIVER_BANK * 2);
  });

  it("돌길 두 토막은 물에 닿지 않고 돌다리 양 끝에 맞닿음", () => {
    const [near, far] = deckPathAroundStream();
    const [bStart, bEnd] = segmentEnds(deckStoneBridge());
    const [, nearEnd] = segmentEnds(near);
    const [farStart] = segmentEnds(far);
    expect(nearEnd[0]).toBeCloseTo(bStart[0]);
    expect(nearEnd[1]).toBeCloseTo(bStart[1]);
    expect(farStart[0]).toBeCloseTo(bEnd[0]);
    expect(farStart[1]).toBeCloseTo(bEnd[1]);
    for (const seg of [near, far]) {
      for (const [x, z] of segmentEnds(seg)) expect(distanceToRiver(x, z)).toBeGreaterThan(half - 0.01);
      expect(seg.length).toBeGreaterThan(0.5);
    }
  });
});
