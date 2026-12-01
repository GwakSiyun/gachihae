import { describe, expect, it } from "vitest";
import { SKY_DECK } from "./places";
import { ABOVE_BELL_ROOF, RISE_SECONDS, SKY_LANTERN_AREA, overBellPavilion, risingPosition, skySlot } from "./skyLanternLayout";

describe("하늘 등불 자리", () => {
  it("같은 소원은 늘 같은 자리 (새로고침해도 같음)", () => {
    expect(skySlot(42)).toEqual(skySlot(42));
  });

  it("모두 정해진 하늘 범위 안 (높이 7~16m)", () => {
    for (let id = 1; id <= 300; id++) {
      const s = skySlot(id);
      expect(s.y).toBeGreaterThanOrEqual(SKY_LANTERN_AREA.minHeight);
      expect(s.y).toBeLessThanOrEqual(Math.max(SKY_LANTERN_AREA.maxHeight, ABOVE_BELL_ROOF));
      const dx = s.x - SKY_LANTERN_AREA.center[0];
      const dz = (s.z - SKY_LANTERN_AREA.center[1]) / 0.7;
      expect(Math.hypot(dx, dz)).toBeLessThanOrEqual(SKY_LANTERN_AREA.maxRadius + 1e-9);
    }
  });

  it("보신각 위를 지나는 등불은 지붕보다 높게 (지붕에 박히지 않음)", () => {
    let over = 0;
    for (let id = 1; id <= 500; id++) {
      const s = skySlot(id);
      if (overBellPavilion(s.x, s.z)) {
        over++;
        expect(s.y).toBeGreaterThanOrEqual(ABOVE_BELL_ROOF);
      }
    }
    expect(over).toBeGreaterThan(0);
  });

  it("이웃한 소원 50개가 한곳에 뭉치지 않음 (가로 범위가 넓게 퍼짐)", () => {
    const xs = Array.from({ length: 50 }, (_, i) => skySlot(i + 1).x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(SKY_LANTERN_AREA.maxRadius);
  });
});

describe("내 등불 떠오르기", () => {
  const slot = skySlot(7);

  it("소원등 광장 위에서 출발", () => {
    const p = risingPosition(slot, 0);
    expect(p.x).toBeCloseTo(SKY_DECK.center[0]);
    expect(p.z).toBeCloseTo(SKY_DECK.center[1]);
    expect(p.done).toBe(false);
  });

  it("시간이 지나면 하늘 자리에 도착하고 계속 올라가기만 함", () => {
    let prevY = -Infinity;
    for (let t = 0; t <= RISE_SECONDS; t += 0.5) {
      const p = risingPosition(slot, t);
      expect(p.y).toBeGreaterThanOrEqual(prevY - 1e-9);
      prevY = p.y;
    }
    const end = risingPosition(slot, RISE_SECONDS);
    expect(end.done).toBe(true);
    expect(end.x).toBeCloseTo(slot.x);
    expect(end.y).toBeCloseTo(slot.y);
    expect(end.z).toBeCloseTo(slot.z);
  });
});
