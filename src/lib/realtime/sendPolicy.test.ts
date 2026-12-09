import { describe, expect, it } from "vitest";
import { HEARTBEAT_MS, MAX_SEND_INTERVAL_MS, MIN_SEND_INTERVAL_MS, TURN_SEND_MIN_MS, interpDelayFor, sendIntervalFor, shouldSendPose, type SentPose } from "./sendPolicy";

const SEND_INTERVAL_MS = 1000;

const last: SentPose = { x: 0, z: 0, f: 0, at: 10_000 };

describe("shouldSendPose", () => {
  it("처음에는 보낸다", () => {
    expect(shouldSendPose({ x: NaN, z: NaN, f: NaN, at: NaN }, { x: 0, z: 0, f: 0 }, 0, SEND_INTERVAL_MS)).toBe(true);
  });

  it("움직이는 중엔 1초에 한 번", () => {
    const cur = { x: 1, z: 0, f: 0 };
    expect(shouldSendPose(last, cur, last.at + SEND_INTERVAL_MS - 1, SEND_INTERVAL_MS)).toBe(false);
    expect(shouldSendPose(last, cur, last.at + SEND_INTERVAL_MS, SEND_INTERVAL_MS)).toBe(true);
  });

  it("가만히 있으면 15초에 한 번", () => {
    const cur = { x: 0, z: 0, f: 0 };
    expect(shouldSendPose(last, cur, last.at + SEND_INTERVAL_MS * 3, SEND_INTERVAL_MS)).toBe(false);
    expect(shouldSendPose(last, cur, last.at + HEARTBEAT_MS, SEND_INTERVAL_MS)).toBe(true);
  });

  it("걷다 방향을 크게 꺾으면 1초를 기다리지 않고 바로 보낸다", () => {
    const cur = { x: 0.5, z: 0, f: 1 };
    expect(shouldSendPose(last, cur, last.at + TURN_SEND_MIN_MS, SEND_INTERVAL_MS)).toBe(true);
  });

  it("꺾어도 너무 자주는 안 보낸다", () => {
    const cur = { x: 0.5, z: 0, f: 1 };
    expect(shouldSendPose(last, cur, last.at + TURN_SEND_MIN_MS - 1, SEND_INTERVAL_MS)).toBe(false);
  });

  it("조금 흔들린 방향은 꺾은 걸로 보지 않는다", () => {
    const cur = { x: 0.5, z: 0, f: 0.1 };
    expect(shouldSendPose(last, cur, last.at + TURN_SEND_MIN_MS, SEND_INTERVAL_MS)).toBe(false);
  });

  it("방향은 −π↔π 경계에서 가까운 쪽으로 잰다", () => {
    const edge: SentPose = { x: 0, z: 0, f: Math.PI - 0.05, at: 10_000 };
    const cur = { x: 0.5, z: 0, f: -Math.PI + 0.05 };
    expect(shouldSendPose(edge, cur, edge.at + TURN_SEND_MIN_MS, SEND_INTERVAL_MS)).toBe(false);
  });
});

describe("사람 수에 따른 전송 간격", () => {
  it("적을 땐 가장 부드럽게, 많아질수록 느려지다 상한에서 멈춘다", () => {
    expect(sendIntervalFor(1)).toBe(MIN_SEND_INTERVAL_MS);
    expect(sendIntervalFor(4)).toBe(MIN_SEND_INTERVAL_MS);
    expect(sendIntervalFor(8)).toBeGreaterThan(sendIntervalFor(6));
    expect(sendIntervalFor(500)).toBe(MAX_SEND_INTERVAL_MS);
    let prev = 0;
    for (let n = 1; n <= 40; n++) {
      const v = sendIntervalFor(n);
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
    }
  });

  it("전체 메시지(사람 수² × 초당 전송 수)가 예산을 넘지 않는다 (상한 간격 전까지)", () => {
    for (let n = 1; n <= 16; n++) {
      const perSec = 1000 / sendIntervalFor(n);
      if (sendIntervalFor(n) <= MIN_SEND_INTERVAL_MS) continue;
      expect(n * n * perSec).toBeLessThanOrEqual(150 * 1.02);
    }
  });

  it("받는 쪽 지연은 보내는 간격보다 길다", () => {
    for (const n of [1, 5, 10, 30]) expect(interpDelayFor(n)).toBeGreaterThan(sendIntervalFor(n));
    expect(interpDelayFor(1)).toBe(450);
  });
});
