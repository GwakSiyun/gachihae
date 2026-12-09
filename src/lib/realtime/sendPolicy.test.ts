import { describe, expect, it } from "vitest";
import { HEARTBEAT_MS, SEND_INTERVAL_MS, TURN_SEND_MIN_MS, shouldSendPose, type SentPose } from "./sendPolicy";

const last: SentPose = { x: 0, z: 0, f: 0, at: 10_000 };

describe("shouldSendPose", () => {
  it("처음에는 보낸다", () => {
    expect(shouldSendPose({ x: NaN, z: NaN, f: NaN, at: NaN }, { x: 0, z: 0, f: 0 }, 0)).toBe(true);
  });

  it("움직이는 중엔 1초에 한 번", () => {
    const cur = { x: 1, z: 0, f: 0 };
    expect(shouldSendPose(last, cur, last.at + SEND_INTERVAL_MS - 1)).toBe(false);
    expect(shouldSendPose(last, cur, last.at + SEND_INTERVAL_MS)).toBe(true);
  });

  it("가만히 있으면 15초에 한 번", () => {
    const cur = { x: 0, z: 0, f: 0 };
    expect(shouldSendPose(last, cur, last.at + SEND_INTERVAL_MS * 3)).toBe(false);
    expect(shouldSendPose(last, cur, last.at + HEARTBEAT_MS)).toBe(true);
  });

  it("걷다 방향을 크게 꺾으면 1초를 기다리지 않고 바로 보낸다", () => {
    const cur = { x: 0.5, z: 0, f: 1 };
    expect(shouldSendPose(last, cur, last.at + TURN_SEND_MIN_MS)).toBe(true);
  });

  it("꺾어도 너무 자주는 안 보낸다", () => {
    const cur = { x: 0.5, z: 0, f: 1 };
    expect(shouldSendPose(last, cur, last.at + TURN_SEND_MIN_MS - 1)).toBe(false);
  });

  it("조금 흔들린 방향은 꺾은 걸로 보지 않는다", () => {
    const cur = { x: 0.5, z: 0, f: 0.1 };
    expect(shouldSendPose(last, cur, last.at + TURN_SEND_MIN_MS)).toBe(false);
  });

  it("방향은 −π↔π 경계에서 가까운 쪽으로 잰다", () => {
    const edge: SentPose = { x: 0, z: 0, f: Math.PI - 0.05, at: 10_000 };
    const cur = { x: 0.5, z: 0, f: -Math.PI + 0.05 };
    expect(shouldSendPose(edge, cur, edge.at + TURN_SEND_MIN_MS)).toBe(false);
  });
});
