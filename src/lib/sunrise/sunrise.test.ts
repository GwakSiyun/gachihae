import { describe, expect, it } from "vitest";
import {
  NEW_YEAR_DAY_END_MS,
  NEW_YEAR_MS,
  SUNRISE_DURATION_MS,
  keyframeAt,
  lanternRelease,
  parsePreview,
  sunElevation,
  sunriseProgress,
} from "./sunrise";

describe("sunriseProgress", () => {
  it("새해 전에는 밤이다", () => {
    expect(sunriseProgress(NEW_YEAR_MS - 1, null, 0)).toBe(0);
    expect(sunriseProgress(NEW_YEAR_MS - 86_400_000, null, 0)).toBe(0);
  });

  it("새해 0시부터 서서히 밝아져 끝나면 1이다", () => {
    expect(sunriseProgress(NEW_YEAR_MS, null, 0)).toBe(0);
    expect(sunriseProgress(NEW_YEAR_MS + SUNRISE_DURATION_MS / 2, null, 0)).toBeCloseTo(0.5);
    expect(sunriseProgress(NEW_YEAR_MS + SUNRISE_DURATION_MS, null, 0)).toBe(1);
  });

  it("첫날 낮에는 1을 유지하고, 첫날이 끝나면 다시 밤이다", () => {
    expect(sunriseProgress(NEW_YEAR_MS + 6 * 3_600_000, null, 0)).toBe(1);
    expect(sunriseProgress(NEW_YEAR_DAY_END_MS - 30_000, null, 0)).toBeCloseTo(0.5);
    expect(sunriseProgress(NEW_YEAR_DAY_END_MS, null, 0)).toBe(0);
  });

  it("진행도는 시간이 갈수록 줄지 않는다(밝아지는 동안)", () => {
    let prev = -1;
    for (let s = 0; s <= 60; s += 5) {
      const p = sunriseProgress(NEW_YEAR_MS + s * 1000, null, 0);
      expect(p).toBeGreaterThanOrEqual(prev);
      prev = p;
    }
  });

  it("미리 보기: sunrise 는 시작 시각부터, day 는 낮 고정", () => {
    expect(sunriseProgress(1000, "sunrise", 1000)).toBe(0);
    expect(sunriseProgress(1000 + SUNRISE_DURATION_MS / 2, "sunrise", 1000)).toBeCloseTo(0.5);
    expect(sunriseProgress(1000 + SUNRISE_DURATION_MS * 3, "sunrise", 1000)).toBe(1);
    expect(sunriseProgress(0, "day", 0)).toBe(1);
  });
});

describe("parsePreview", () => {
  it("알려진 값만 받는다", () => {
    expect(parsePreview("?preview=sunrise")).toBe("sunrise");
    expect(parsePreview("?preview=day")).toBe("day");
    expect(parsePreview("?preview=night")).toBeNull();
    expect(parsePreview("")).toBeNull();
  });
});

describe("keyframeAt", () => {
  it("0=밤, 0.5=새벽, 1=낮 위치로 나눈다", () => {
    expect(keyframeAt(0)).toEqual({ segment: 0, t: 0 });
    expect(keyframeAt(0.25)).toEqual({ segment: 0, t: 0.5 });
    expect(keyframeAt(0.5)).toEqual({ segment: 1, t: 0 });
    expect(keyframeAt(1)).toEqual({ segment: 1, t: 1 });
    expect(keyframeAt(5)).toEqual({ segment: 1, t: 1 });
  });
});

describe("sunElevation", () => {
  it("지평선 아래에서 시작해 점점 올라간다", () => {
    expect(sunElevation(0)).toBeLessThan(0);
    expect(sunElevation(1)).toBeGreaterThan(0.3);
    expect(sunElevation(0.6)).toBeGreaterThan(sunElevation(0.4));
  });
});

describe("lanternRelease", () => {
  it("밤에는 제자리, 해가 다 뜨면 모두 사라진다", () => {
    for (const phase of [0, 1, 3, 6]) {
      expect(lanternRelease(0, phase)).toEqual({ rise: 0, scale: 1 });
      expect(lanternRelease(1, phase).scale).toBe(0);
    }
  });

  it("올라가는 동안 높이는 줄지 않고, 등불마다 출발이 다르다", () => {
    let prev = 0;
    for (let p = 0; p <= 1; p += 0.05) {
      const r = lanternRelease(p, 2).rise;
      expect(r).toBeGreaterThanOrEqual(prev);
      prev = r;
    }
    expect(lanternRelease(0.3, 0.1).rise).not.toBe(lanternRelease(0.3, 5).rise);
  });
});
