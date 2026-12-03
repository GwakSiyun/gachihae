import { describe, expect, it } from "vitest";
import { parseMusicPref } from "./bgm";

describe("배경음악 설정", () => {
  it("기본은 켜짐, 끈 적 있으면 꺼짐", () => {
    expect(parseMusicPref(null)).toBe(true);
    expect(parseMusicPref("on")).toBe(true);
    expect(parseMusicPref("off")).toBe(false);
    expect(parseMusicPref("이상한 값")).toBe(true);
  });
});
