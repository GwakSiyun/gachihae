import { beforeEach, describe, expect, it } from "vitest";
import { FALLBACK_PEER_NAME, INTERP_DELAY_MS, applyEmote, applyPose, clearPeers, getPeer, getPeerRoster, parsePeerProfile, parsePose, poseAt, removePeer, stepPeer, upsertPeer, type Peer, type PoseSnapshot } from "./peers";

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

describe("부드럽게 이어 그리기", () => {
  it("parsePose 는 보낸 시각(t)도 읽고 이상한 값은 버린다", () => {
    expect(parsePose({ x: 1, z: 2, f: 0, t: 1700000000000 })?.sentAt).toBe(1700000000000);
    expect(parsePose({ x: 1, z: 2, f: 0 })?.sentAt).toBeUndefined();
    expect(parsePose({ x: 1, z: 2, f: 0, t: "abc" })?.sentAt).toBeUndefined();
    expect(parsePose({ x: 1, z: 2, f: 0, t: -5 })?.sentAt).toBeUndefined();
  });

  const snap = (at: number, x: number, z = 0, facing = 0): PoseSnapshot => ({ at, x, z, facing });
  const peerWith = (snaps: PoseSnapshot[]): Peer => ({ id: "a", profile, x: 0, z: 0, facing: 0, speed: 0, snaps, offsets: [], emote: null, emoteAt: null, placed: true });

  it("지연만큼 과거 시각의 앞뒤 두 위치 사이를 일정하게 이음 (순간이동·멈칫 없이)", () => {
    const snaps = [snap(1000, 0), snap(1200, 1), snap(1400, 2)];
    // 지금이 1000+지연 → 첫 위치, 1100+지연 → 첫·둘째 한가운데 …
    expect(poseAt(snaps, 1000 + INTERP_DELAY_MS)?.x).toBeCloseTo(0, 6);
    expect(poseAt(snaps, 1100 + INTERP_DELAY_MS)?.x).toBeCloseTo(0.5, 6);
    expect(poseAt(snaps, 1200 + INTERP_DELAY_MS)?.x).toBeCloseTo(1, 6);
    expect(poseAt(snaps, 1300 + INTERP_DELAY_MS)?.x).toBeCloseTo(1.5, 6);
  });

  it("같은 간격으로 걸으면 매 프레임 같은 거리씩 움직임 (뿅뿅 아님)", () => {
    const snaps = [snap(0, 0), snap(200, 0.6), snap(400, 1.2), snap(600, 1.8)];
    const xs = [0, 1, 2, 3, 4, 5].map((i) => poseAt(snaps, INTERP_DELAY_MS + 100 + i * 50)?.x ?? NaN);
    const steps = xs.slice(1).map((x, i) => x - (xs[i] ?? 0));
    for (const d of steps) expect(d).toBeCloseTo(0.15, 6);
  });

  it("위치를 1초마다 받아도 위치를 받는 순간 속도가 확 바뀌지 않는다 (꺾이는 길)", () => {
    // 오른쪽으로 걷다가 앞(+z)으로 꺾는 길 — 직선으로만 이으면 위치를 받는 순간 속도 방향이 갑자기 바뀜
    const snaps = [snap(0, 0, 0), snap(1000, 3, 0), snap(2000, 6, 0), snap(3000, 6, 3), snap(4000, 6, 6)];
    const speedAt = (ms: number): number => {
      const a = poseAt(snaps, INTERP_DELAY_MS + ms - 10);
      const b = poseAt(snaps, INTERP_DELAY_MS + ms + 10);
      return Math.hypot((b?.x ?? 0) - (a?.x ?? 0), (b?.z ?? 0) - (a?.z ?? 0)) / 0.02;
    };
    // 꺾이는 점(2000ms) 앞뒤 속도 차이가 작다
    expect(Math.abs(speedAt(1990) - speedAt(2010))).toBeLessThan(0.3);
    // 시작·끝 위치는 정확히 지난다
    expect(poseAt(snaps, INTERP_DELAY_MS + 2000)?.x).toBeCloseTo(6, 6);
    expect(poseAt(snaps, INTERP_DELAY_MS + 2000)?.z).toBeCloseTo(0, 6);
  });

  it("통신이 늦거나 몰려 와도 보낸 시각 기준이라 간격이 고르다", () => {
    clearPeers();
    upsertPeer("j", profile);
    // 1초 간격으로 보냈지만 받은 시각은 들쭉날쭉 (지연 100·350·100·600ms), 받는 기기 시계는 보낸 기기보다 5000ms 앞
    const sent = [1000, 2000, 3000, 4000];
    const delay = [100, 350, 100, 600];
    sent.forEach((t, i) => applyPose("j", { x: i, z: 0, facing: 0, sentAt: t }, t + 5000 + (delay[i] ?? 0)));
    const ats = getPeer("j")?.snaps.map((s) => s.at) ?? [];
    const gaps = ats.slice(1).map((at, i) => at - (ats[i] ?? 0));
    expect(gaps).toEqual([1000, 1000, 1000]);
  });

  it("순서가 바뀌어 온 메시지도 시간이 거꾸로 가지 않는다", () => {
    clearPeers();
    upsertPeer("k", profile);
    applyPose("k", { x: 0, z: 0, facing: 0, sentAt: 2000 }, 7000);
    applyPose("k", { x: 1, z: 0, facing: 0, sentAt: 1000 }, 7100);
    const ats = getPeer("k")?.snaps.map((s) => s.at) ?? [];
    expect((ats[1] ?? 0) > (ats[0] ?? 0)).toBe(true);
  });

  it("보낸 시각이 없는 옛 메시지는 받은 시각을 쓴다", () => {
    clearPeers();
    upsertPeer("m", profile);
    applyPose("m", { x: 0, z: 0, facing: 0 }, 4321);
    expect(getPeer("m")?.snaps[0]?.at).toBe(4321);
  });

  it("새 위치가 아직 안 왔으면(멈춤·지연) 마지막 위치에 서 있음, 너무 오래된 때는 첫 위치", () => {
    const snaps = [snap(1000, 0), snap(1200, 1)];
    expect(poseAt(snaps, 5000)?.x).toBe(1);
    expect(poseAt(snaps, 0)?.x).toBe(0);
    expect(poseAt([], 1000)).toBeNull();
  });

  it("멀리 떨어진 두 위치 사이는 이어 그리지 않고 바로 옮김", () => {
    const snaps = [snap(1000, 0), snap(1200, 50)];
    expect(poseAt(snaps, 1100 + INTERP_DELAY_MS)?.x).toBe(50);
  });

  it("방향은 가까운 쪽으로 돈다 (−π↔π 경계)", () => {
    const snaps = [snap(1000, 0, 0, Math.PI - 0.1), snap(1200, 0, 0, -Math.PI + 0.1)];
    const mid = poseAt(snaps, 1100 + INTERP_DELAY_MS)?.facing ?? 0;
    expect(Math.abs(Math.abs(mid) - Math.PI)).toBeLessThan(0.01);
  });

  it("걷는 빠르기: 움직이면 생기고 멈추면 0으로", () => {
    const p = peerWith([snap(0, 0), snap(1000, 3.2)]);
    stepPeer(p, 1 / 60, INTERP_DELAY_MS + 100);
    stepPeer(p, 1 / 60, INTERP_DELAY_MS + 116);
    expect(p.speed).toBeGreaterThan(0);
    for (let i = 0; i < 60; i++) stepPeer(p, 1 / 60, 20000);
    expect(p.speed).toBeLessThan(0.05);
  });

  it("아직 위치를 못 받았으면 움직이지 않음", () => {
    const p = { ...peerWith([snap(0, 5)]), placed: false };
    stepPeer(p, 1 / 60, 5000);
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
