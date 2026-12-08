import { describe, expect, it } from "vitest";
import { RIVER_SIGN } from "../../components/scene/village/riverLanternLayout";
import { BELL_PLACE, BELL_TERRACE, SKY_DECK, STEP, deckEntranceAngle, deckStairsLength } from "../../components/scene/village/places";
import { PLAZA } from "../../components/scene/village/ground";
import { zoneAt } from "./zones";

describe("가까이 가면 버튼 뜨는 자리", () => {
  it("소원등 광장 위", () => {
    expect(zoneAt(SKY_DECK.center[0], SKY_DECK.center[1])).toBe("deck");
  });

  it("계단은 아래에서 두 번째 칸부터 뜨고, 맨 아랫단·계단 앞 바닥에선 안 뜸", () => {
    const a = deckEntranceAngle();
    const at = (along: number): ReturnType<typeof zoneAt> =>
      zoneAt(SKY_DECK.center[0] + Math.cos(a) * along, SKY_DECK.center[1] + Math.sin(a) * along);
    const stairsTop = SKY_DECK.radius - 0.1;
    expect(at(stairsTop + deckStairsLength() - STEP.depth * 1.5)).toBe("deck"); // 두 번째 칸
    expect(at(stairsTop + deckStairsLength() - STEP.depth * 0.5)).toBeNull(); // 맨 아랫단
    expect(at(stairsTop + deckStairsLength() + 0.8)).toBeNull(); // 계단 앞 바닥
  });

  it("강가 팻말 앞", () => {
    expect(zoneAt(RIVER_SIGN.position[0], RIVER_SIGN.position[1] + 1.5)).toBe("river");
  });

  it("돌 광장 가운데(처음 자리)에선 버튼 없음", () => {
    expect(zoneAt(PLAZA.center[0], PLAZA.center[1])).toBeNull();
  });
});

describe("보신각 종 앞", () => {
  it("종각 계단을 올라 마루 위면 [종 치기], 계단 앞 축대 위·계단 아래 바닥은 아님", () => {
    const [bx, bz] = BELL_PLACE.center;
    expect(zoneAt(bx, bz + 2)).toBe("bell");
    expect(zoneAt(bx, bz + 6.5)).toBeNull(); // 축대 위 종각 계단 앞
    expect(zoneAt(bx, bz + BELL_TERRACE.front + 3)).toBeNull();
  });
});

describe("부적 상점 앞", () => {
  it("카운터 앞 돌길은 [부적 받기], 먼 곳·돌 광장 가운데는 아님", async () => {
    const { CHARM_SHOP, charmShopFrontX } = await import("../../components/scene/village/places");
    expect(zoneAt(charmShopFrontX() + 1, CHARM_SHOP.center[1])).toBe("charm");
    expect(zoneAt(charmShopFrontX() + 5, CHARM_SHOP.center[1])).toBeNull();
    expect(zoneAt(PLAZA.center[0], PLAZA.center[1])).toBeNull();
  });
});

describe("포장마차 앞", () => {
  it("카운터 앞 돌길은 [만들기], 먼 곳은 아님", async () => {
    const { FOOD_STALL, foodStallFrontX } = await import("../../components/scene/village/places");
    expect(zoneAt(foodStallFrontX() - 1, FOOD_STALL.center[1])).toBe("food");
    expect(zoneAt(foodStallFrontX() - 5, FOOD_STALL.center[1])).toBeNull();
  });
});
