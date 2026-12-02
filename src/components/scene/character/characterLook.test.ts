import { describe, expect, it } from "vitest";
import {
  CHEW_SECONDS,
  HANBOK_COLORS,
  STRIDE_SECONDS,
  hanbokColorById,
  isGender,
  mouthOpen,
  pickHanbokColor,
  walkPose,
} from "./characterLook";

describe("한복 색", () => {
  it("색 id 가 겹치지 않고 모두 #rrggbb", () => {
    const ids = HANBOK_COLORS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of HANBOK_COLORS) for (const hex of [c.top, c.bottom, c.accent]) expect(hex).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("랜덤은 목록 안에서만, 경계값도 안전", () => {
    expect(pickHanbokColor(() => 0)).toBe(HANBOK_COLORS[0]);
    expect(pickHanbokColor(() => 0.999999)).toBe(HANBOK_COLORS[HANBOK_COLORS.length - 1]);
  });

  it("저장값이 깨져 있으면 첫 색", () => {
    expect(hanbokColorById("sky").id).toBe("sky");
    expect(hanbokColorById("<script>")).toBe(HANBOK_COLORS[0]);
  });

  it("성별 값 검사", () => {
    expect(isGender("male")).toBe(true);
    expect(isGender("female")).toBe(true);
    expect(isGender("x")).toBe(false);
    expect(isGender(null)).toBe(false);
  });
});

describe("걷는 자세", () => {
  it("서 있으면 움직임 없음", () => {
    for (const t of [0, 0.3, 1.7]) {
      const p = walkPose(t, 0);
      expect(Math.abs(p.leg) + Math.abs(p.arm) + p.bob + Math.abs(p.sway)).toBe(0);
    }
  });

  it("팔은 다리와 반대로", () => {
    const p = walkPose(STRIDE_SECONDS / 4, 1);
    expect(p.leg).toBeGreaterThan(0);
    expect(p.arm).toBeLessThan(0);
  });

  it("한 걸음 주기마다 같은 자세", () => {
    const a = walkPose(0.2, 1);
    const b = walkPose(0.2 + STRIDE_SECONDS, 1);
    expect(b.leg).toBeCloseTo(a.leg, 6);
    expect(b.bob).toBeCloseTo(a.bob, 6);
  });

  it("speed 범위 밖 값은 0~1 로 자름", () => {
    expect(walkPose(STRIDE_SECONDS / 4, 5).leg).toBeCloseTo(walkPose(STRIDE_SECONDS / 4, 1).leg, 6);
    expect(walkPose(STRIDE_SECONDS / 4, -1).leg).toBe(0);
  });
});

describe("먹기 (입 벌리기)", () => {
  it("안 먹을 땐 입을 다묾", () => {
    expect(mouthOpen(0.3, false)).toBe(0);
  });

  it("먹을 땐 0~1 사이로 벌렸다 다묾", () => {
    const values = Array.from({ length: 20 }, (_, i) => mouthOpen((i / 20) * CHEW_SECONDS, true));
    for (const v of values) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
    expect(Math.max(...values)).toBeGreaterThan(0.9);
    expect(Math.min(...values)).toBeLessThan(0.1);
  });
});
