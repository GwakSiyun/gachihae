import { beforeEach, describe, expect, it } from "vitest";
import { FALLBACK_PEER_NAME, applyEmote, applyPose, clearPeers, getPeer, getPeerRoster, parsePeerProfile, parsePose, removePeer, stepPeer, upsertPeer, type Peer } from "./peers";

const profile = { name: "곽시윤", gender: "male", colorId: "" } as const;

describe("받은 값 검사", () => {
  it("위치: 숫자 3개만 받고, 이상한 값·마을 밖은 버림", () => {
    expect(parsePose({ x: 1, z: 2, f: 0.5 })).toEqual({ x: 1, z: 2, facing: 0.5 });
    expect(parsePose({ x: "1", z: 2, f: 0 })).toBeNull();
    expect(parsePose({ x: NaN, z: 2, f: 0 })).toBeNull();
    expect(parsePose({ x: 9999, z: 2, f: 0 })).toBeNull();
    expect(parsePose(null)).toBeNull();
  });

  it("프로필: 이름은 정리해서 쓰고, 성별이 틀리면 버림", () => {
    expect(parsePeerProfile({ name: " 곽" + String.fromCharCode(0x200b) + "시윤 ", gender: "female", colorId: "x" })?.name).toBe("곽시윤");
    expect(parsePeerProfile({ name: "곽시윤", gender: "cat", colorId: "" })).toBeNull();
    expect(parsePeerProfile({ name: 123, gender: "male", colorId: "" })).toBeNull();
  });

  it("프로필: 길이·금지어·개인정보에 걸린 이름은 사람은 보이되 이름만 바꿈", () => {
    const fallback = (name: string): string | undefined => parsePeerProfile({ name, gender: "male", colorId: "" })?.name;
    expect(fallback("가나다라마바사아자차카타")).toBe(FALLBACK_PEER_NAME);
    expect(fallback("가")).toBe(FALLBACK_PEER_NAME);
    expect(fallback(String.fromCharCode(0x200b))).toBe(FALLBACK_PEER_NAME);
    expect(fallback("시 발")).toBe(FALLBACK_PEER_NAME);
    expect(fallback("a@b.com")).toBe(FALLBACK_PEER_NAME);
    expect(fallback("포근한 눈송이")).toBe("포근한 눈송이");
  });
});

describe("부드럽게 따라가기", () => {
  const base = (): Peer => ({ id: "a", profile, x: 0, z: 0, facing: 0, speed: 0, targetX: 2, targetZ: 0, targetFacing: 0, emote: null, emoteAt: null, placed: true });

  it("목표 쪽으로 다가가고 걷는 빠르기가 생김", () => {
    const p = base();
    stepPeer(p, 1 / 60);
    expect(p.x).toBeGreaterThan(0);
    expect(p.x).toBeLessThan(2);
    expect(p.speed).toBeGreaterThan(0);
  });

  it("오래 두면 목표에 붙고 서 있게 됨", () => {
    const p = base();
    for (let i = 0; i < 300; i++) stepPeer(p, 1 / 60);
    expect(p.x).toBeCloseTo(2, 1);
    expect(p.speed).toBeLessThan(0.05);
  });

  it("너무 멀면 바로 옮김", () => {
    const p = { ...base(), targetX: 50 };
    stepPeer(p, 1 / 60);
    expect(p.x).toBe(50);
  });

  it("방향은 가까운 쪽으로 돈다 (−π↔π 경계)", () => {
    const p = { ...base(), facing: Math.PI - 0.1, targetFacing: -Math.PI + 0.1, targetX: 0 };
    stepPeer(p, 1 / 60);
    expect(Math.abs(p.facing - (Math.PI - 0.1))).toBeLessThan(0.2);
  });

  it("아직 위치를 못 받았으면 움직이지 않음", () => {
    const p = { ...base(), placed: false };
    stepPeer(p, 1 / 60);
    expect(p.x).toBe(0);
  });
});

describe("저장소", () => {
  beforeEach(() => clearPeers());

  it("프로필이 와야 목록에 들어오고, 위치는 그 뒤부터 반영", () => {
    applyPose("a", { x: 1, z: 1, facing: 0 });
    expect(getPeerRoster()).toHaveLength(0);
    upsertPeer("a", profile);
    expect(getPeerRoster()).toHaveLength(1);
    expect(getPeer("a")?.placed).toBe(false);
    applyPose("a", { x: 3, z: 4, facing: 1 });
    expect(getPeer("a")).toMatchObject({ placed: true, x: 3, z: 4 });
  });

  it("나가면 목록에서 빠지고, 같은 프로필 다시 받아도 목록은 그대로", () => {
    upsertPeer("a", profile);
    const before = getPeerRoster();
    upsertPeer("a", { ...profile });
    expect(getPeerRoster()).toBe(before);
    removePeer("a");
    expect(getPeerRoster()).toHaveLength(0);
  });
});

describe("다른 사람의 이모트", () => {
  beforeEach(() => clearPeers());

  it("모르는 사람의 이모트는 무시, 아는 사람은 반영하고 쿨타임 안 연타는 무시", () => {
    expect(applyEmote("a", "wave", 1000)).toBe(false);
    upsertPeer("a", profile);
    expect(applyEmote("a", "wave", 1000)).toBe(true);
    expect(getPeer("a")?.emote).toEqual({ id: "wave", key: 1 });
    expect(applyEmote("a", "heart", 1200)).toBe(false);
    expect(getPeer("a")?.emote?.id).toBe("wave");
    expect(applyEmote("a", "heart", 3000)).toBe(true);
    expect(getPeer("a")?.emote).toEqual({ id: "heart", key: 2 });
  });
});
