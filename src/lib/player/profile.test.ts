import { describe, expect, it } from "vitest";
import { parseProfile } from "./profile";

describe("저장된 캐릭터", () => {
  it("정상 값은 그대로", () => {
    expect(parseProfile('{"gender":"female","nickname":"포근한 호빵","colorId":"sky"}')).toEqual({
      gender: "female",
      nickname: "포근한 호빵",
      colorId: "sky",
    });
  });

  it("없거나 깨졌거나 닉네임 길이가 안 맞으면 null (온보딩 다시)", () => {
    expect(parseProfile(null)).toBeNull();
    expect(parseProfile("not json")).toBeNull();
    expect(parseProfile('{"gender":"x","nickname":"호빵"}')).toBeNull();
    expect(parseProfile('{"gender":"male","nickname":"가"}')).toBeNull();
    expect(parseProfile('{"gender":"male","nickname":"열한글자가넘는닉네임이야"}')).toBeNull();
  });

  it("모르는 한복 색은 첫 색으로", () => {
    expect(parseProfile('{"gender":"male","nickname":"호빵맨","colorId":"<x>"}')?.colorId).toBe("peach");
  });
});
