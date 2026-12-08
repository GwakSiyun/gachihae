import { describe, expect, it } from "vitest";
import { EMOTES, EMOTE_COOLDOWN_MS, emoteCoolingDown, emotePose, emoteSeconds, parseEmote } from "./emotes";

describe("이모트 자세", () => {
  it("시작 직후엔 평소 자세, 가운데엔 완전한 자세, 끝나면 다시 평소", () => {
    for (const e of EMOTES) {
      expect(emotePose(e.id, 0).weight).toBe(0);
      expect(emotePose(e.id, e.seconds / 2).weight).toBe(1);
      expect(emotePose(e.id, e.seconds + 0.01).weight).toBe(0);
      expect(emotePose(e.id, -1).weight).toBe(0);
    }
  });

  it("인사: 오른팔만 올리고 좌우로 흔듦", () => {
    const a = emotePose("wave", 1.0);
    const b = emotePose("wave", 1.1);
    expect(a.leftArm).toBeNull();
    expect(a.rightArm?.x).toBeLessThan(-2);
    expect(a.rightArm?.z).not.toBe(b.rightArm?.z);
  });

  it("하트: 두 팔을 앞으로(머리 위로 올리면 얼굴에 파묻힘), 손끝이 서로 몸 쪽으로 모임", () => {
    const p = emotePose("heart", 1.3);
    expect(p.leftArm?.x).toBeGreaterThan(-2);
    expect(p.leftArm?.x).toBeLessThan(-1.2);
    expect(p.rightArm?.x).toBeLessThan(-1.2);
    expect(p.leftArm?.z).toBeLessThan(0);
    expect(p.rightArm?.z).toBeGreaterThan(0);
  });

  it("절: 무릎 꿇고(kneel 1) 엎드렸다가(lean) 다시 일어남", () => {
    const hold = emotePose("bow", 2.0);
    expect(hold.kneel).toBe(1);
    expect(hold.lean).toBeCloseTo(1.0, 5);
    expect(hold.leftArm?.x).toBeLessThan(-1.5);
    const start = emotePose("bow", 0.1);
    expect(start.kneel).toBeGreaterThan(0);
    expect(start.kneel).toBeLessThan(0.2);
    expect(start.lean).toBe(0);
    const end = emotePose("bow", emoteSeconds("bow") - 0.02);
    expect(end.kneel).toBeLessThan(0.1);
    expect(end.lean).toBe(0);
  });
});

describe("쿨타임·검사", () => {
  it("쿨타임 안에서만 막음", () => {
    expect(emoteCoolingDown(null, 0)).toBe(false);
    expect(emoteCoolingDown(1000, 1000 + EMOTE_COOLDOWN_MS - 1)).toBe(true);
    expect(emoteCoolingDown(1000, 1000 + EMOTE_COOLDOWN_MS)).toBe(false);
  });

  it("받은 값: wave/heart/bow 만", () => {
    expect(parseEmote({ e: "heart" })).toBe("heart");
    expect(parseEmote({ e: "dance" })).toBeNull();
    expect(parseEmote("heart")).toBeNull();
    expect(parseEmote(null)).toBeNull();
  });
});
