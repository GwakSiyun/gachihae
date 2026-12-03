import { describe, expect, it } from "vitest";
import { BELL_COOLDOWN_SECONDS, HIT_SECONDS, SETTLE_SECONDS, cooldownLeft, strikePose } from "./bellStrike";

describe("종 치기 동작", () => {
  it("누르기 전·다 멈춘 뒤엔 가만히", () => {
    expect(strikePose(-1)).toEqual({ log: 0, bell: 0 });
    expect(strikePose(SETTLE_SECONDS + 0.1)).toEqual({ log: 0, bell: 0 });
  });

  it("당목은 먼저 종 쪽으로 밀려 닿고, 그다음 뒤로 튕김", () => {
    expect(strikePose(HIT_SECONDS).log).toBeGreaterThan(0);
    const back = Math.min(...Array.from({ length: 40 }, (_, i) => strikePose(HIT_SECONDS + 0.1 + i * 0.02).log));
    expect(back).toBeLessThan(-0.1);
  });

  it("종은 맞은 뒤에만 흔들리고 점점 줄어듦", () => {
    expect(strikePose(HIT_SECONDS * 0.5).bell).toBe(0);
    const early = Math.max(...Array.from({ length: 20 }, (_, i) => Math.abs(strikePose(HIT_SECONDS + i * 0.03).bell)));
    const late = Math.max(...Array.from({ length: 20 }, (_, i) => Math.abs(strikePose(2.2 + i * 0.03).bell)));
    expect(late).toBeLessThan(early * 0.3);
  });

  it("다 멈출 때쯤엔 거의 제자리 (툭 끊기지 않게)", () => {
    const p = strikePose(SETTLE_SECONDS - 0.01);
    expect(Math.abs(p.log)).toBeLessThan(0.01);
    expect(Math.abs(p.bell)).toBeLessThan(0.002);
  });
});

describe("쿨타임", () => {
  it("한 번도 안 쳤으면 0, 친 직후엔 2초, 2초 뒤엔 0", () => {
    expect(cooldownLeft(null, 1000)).toBe(0);
    expect(cooldownLeft(1000, 1000)).toBe(BELL_COOLDOWN_SECONDS);
    expect(cooldownLeft(1000, 1000 + BELL_COOLDOWN_SECONDS * 1000)).toBe(0);
  });
});
