import { describe, expect, it } from "vitest";
import { gaugePosition, judgeGauge, randomZone } from "./gauge";

describe("게이지 표시", () => {
  it("0 에서 시작해 반 주기에 1, 한 주기에 다시 0 (왕복)", () => {
    expect(gaugePosition(0, 1000)).toBe(0);
    expect(gaugePosition(250, 1000)).toBeCloseTo(0.5, 6);
    expect(gaugePosition(500, 1000)).toBeCloseTo(1, 6);
    expect(gaugePosition(750, 1000)).toBeCloseTo(0.5, 6);
    expect(gaugePosition(1000, 1000)).toBeCloseTo(0, 6);
  });

  it("항상 0~1 안, 음수 시간도 안전", () => {
    for (let t = -3000; t < 3000; t += 37) {
      const p = gaugePosition(t, 900);
      expect(p).toBeGreaterThanOrEqual(0);
      expect(p).toBeLessThanOrEqual(1);
    }
  });
});

describe("판정·구간", () => {
  it("구간 안(경계 포함)이면 성공, 밖이면 실패", () => {
    const zone = { center: 0.5, half: 0.1 };
    expect(judgeGauge(0.5, zone)).toBe(true);
    expect(judgeGauge(0.59, zone)).toBe(true);
    expect(judgeGauge(0.61, zone)).toBe(false);
    expect(judgeGauge(0.39, zone)).toBe(false);
  });

  it("새 구간은 늘 막대 안쪽(양끝 0.1 비움)에 있음", () => {
    for (let i = 0; i <= 20; i++) {
      const z = randomZone(() => i / 20, 0.1);
      expect(z.center - z.half).toBeGreaterThanOrEqual(0.1 - 1e-9);
      expect(z.center + z.half).toBeLessThanOrEqual(0.9 + 1e-9);
    }
  });
});
