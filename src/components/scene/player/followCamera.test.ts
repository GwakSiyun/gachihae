import { OCCLUDED_MIN_DISTANCE, easeDistance, occludedDistance } from "./followCamera";
import { describe, expect, it } from "vitest";
import {
  FOLLOW,
  clampDistance,
  clampPitch,
  keyboardVector,
  moveVector,
  orbitPosition,
  turnToward,
  zoomByPinch,
  zoomByTouchpad,
  zoomByWheel,
} from "./followCamera";

describe("3인칭 카메라 위치", () => {
  it("처음엔 캐릭터 뒤(+z) 위쪽", () => {
    const [x, y, z] = orbitPosition([0, 1, 0], 0, FOLLOW.startPitch, FOLLOW.distance, 0);
    expect(x).toBeCloseTo(0, 6);
    expect(y).toBeGreaterThan(1);
    expect(z).toBeGreaterThan(0);
  });

  it("올려다보는 각도여도 땅 밑으로 안 내려감", () => {
    const [, y] = orbitPosition([0, 1, 0], 0, FOLLOW.minPitch, FOLLOW.distance, 0);
    expect(y).toBeGreaterThanOrEqual(FOLLOW.minHeightAboveGround);
  });

  it("위아래 각도는 범위 안으로", () => {
    expect(clampPitch(9)).toBe(FOLLOW.maxPitch);
    expect(clampPitch(-9)).toBe(FOLLOW.minPitch);
  });
});

describe("이동 방향 (카메라가 보는 쪽이 앞)", () => {
  it("처음 카메라(yaw 0)에서 앞 = 북쪽(-z), 오른쪽 = +x", () => {
    const f = moveVector(0, 1, 0);
    expect(f.dz).toBeCloseTo(-1, 6);
    const r = moveVector(1, 0, 0);
    expect(r.dx).toBeCloseTo(1, 6);
  });

  it("카메라를 오른쪽으로 90도 돌리면 앞도 같이 돔", () => {
    const f = moveVector(0, 1, Math.PI / 2);
    expect(f.dx).toBeCloseTo(-1, 6);
    expect(f.dz).toBeCloseTo(0, 6);
  });

  it("대각선이 더 빠르지 않음, 입력 없으면 0", () => {
    const d = moveVector(1, 1, 0);
    expect(Math.hypot(d.dx, d.dz)).toBeCloseTo(1, 6);
    expect(moveVector(0, 0, 0).amount).toBe(0);
  });

  it("몸은 짧은 쪽으로 조금씩 돔", () => {
    expect(turnToward(0, 0.05, 0.1)).toBeCloseTo(0.05, 6);
    expect(turnToward(3, -3, 0.1)).toBeGreaterThan(3); // π 를 넘어 짧은 쪽
  });

  it("WASD·방향키", () => {
    expect(keyboardVector(new Set(["KeyW", "KeyD"]))).toEqual({ x: 1, y: 1 });
    expect(keyboardVector(new Set(["ArrowDown"]))).toEqual({ x: 0, y: -1 });
    expect(keyboardVector(new Set(["KeyA", "KeyD"]))).toEqual({ x: 0, y: 0 });
  });
});

describe("확대·축소", () => {
  it("범위 밖은 끝으로", () => {
    expect(clampDistance(0.5)).toBe(FOLLOW.minDistance);
    expect(clampDistance(99)).toBe(FOLLOW.maxDistance);
  });

  it("휠: 아래로 굴리면 멀리, 위로 굴리면 가까이", () => {
    expect(zoomByWheel(6, 100)).toBeGreaterThan(6);
    expect(zoomByWheel(6, -100)).toBeLessThan(6);
    expect(zoomByWheel(6, 0)).toBe(6);
  });

  it("마우스 휠 한 칸(deltaY 100)은 조금씩 (끝에서 끝으로 튀지 않음)", () => {
    const r = zoomByWheel(6, 100) / 6;
    expect(r).toBeGreaterThan(1.05);
    expect(r).toBeLessThan(1.3);
  });

  it("터치패드 핀치(작은 deltaY)는 더 민감하게, 방향은 휠과 같음", () => {
    expect(zoomByTouchpad(6, 5)).toBeGreaterThan(zoomByWheel(6, 5));
    expect(zoomByTouchpad(6, -5)).toBeLessThan(6);
  });

  it("두 손가락: 벌리면 가까이, 모으면 멀리, 이상한 값은 그대로", () => {
    expect(zoomByPinch(6, 100, 200)).toBeCloseTo(3, 6);
    expect(zoomByPinch(6, 200, 100)).toBeCloseTo(12, 6);
    expect(zoomByPinch(6, 0, 100)).toBe(6);
  });
});

describe("가려졌을 때 카메라 당기기", () => {
  it("머리·몸통이 모두 막히면 가리는 것 앞으로", () => {
    const d = occludedDistance(6, [3, 3.5]);
    expect(d).toBeLessThan(3);
    expect(d).toBeGreaterThan(2);
  });

  it("하나만 막히면(가는 기둥·줄) 그대로", () => {
    expect(occludedDistance(6, [3, null])).toBe(6);
    expect(occludedDistance(6, [null, null])).toBe(6);
  });

  it("아무리 가까워도 최소 거리는 지킴", () => {
    expect(occludedDistance(6, [0.2, 0.3])).toBe(OCCLUDED_MIN_DISTANCE);
  });

  it("당길 때는 빠르게, 돌아갈 때는 천천히", () => {
    const pulledIn = 6 - easeDistance(6, 2, 0.1);
    const backOut = easeDistance(2, 6, 0.1) - 2;
    expect(pulledIn).toBeGreaterThan(backOut);
  });
});
