import { describe, expect, it } from "vitest";
import { VILLAGE_CAMERA, cameraFovFor, elevationBelowTopDeg, topEdgeElevationDeg } from "./camera";
import { PLAZA } from "./ground";
import { BELL_PLACE, SKY_DECK } from "./places";
import {
  PLAZA_CLEAR,
  RISE_SECONDS,
  SKY_LANTERN_AREA,
  TOP_UI_SAFE_PX,
  maxElevationDeg,
  overBellPavilion,
  risingPosition,
  skySlot,
  topUiOffsetPx,
} from "./skyLanternLayout";

const toDeg = (rad: number): number => (rad * 180) / Math.PI;
const desktopTop = topEdgeElevationDeg(cameraFovFor(1050 / 874));
const phoneTop = topEdgeElevationDeg(cameraFovFor(402 / 674));

/** 카메라에서 본 등불의 올려다보는 각도(도) */
function elevationOf(s: { x: number; y: number; z: number }): number {
  const [cx, cy, cz] = VILLAGE_CAMERA.position;
  return toDeg(Math.atan2(s.y - cy, Math.hypot(s.x - cx, s.z - cz)));
}

describe("하늘 등불 자리", () => {
  it("같은 소원은 같은 화면에서 늘 같은 자리", () => {
    expect(skySlot(42, phoneTop)).toEqual(skySlot(42, phoneTop));
  });

  it("PC 가로 화면에서도 모든 등불이 화면 위로 벗어나지 않음 (예전 3번 소원처럼)", () => {
    for (let id = 1; id <= 300; id++) expect(elevationOf(skySlot(id, desktopTop))).toBeLessThanOrEqual(desktopTop - 1);
  });

  it("세로 폰에선 더 높이까지 퍼짐 (위쪽 하늘이 넓음)", () => {
    expect(maxElevationDeg(phoneTop)).toBeGreaterThan(maxElevationDeg(desktopTop) + 5);
    for (let id = 1; id <= 300; id++) expect(elevationOf(skySlot(id, phoneTop))).toBeLessThanOrEqual(phoneTop - 1);
  });

  it("나무 위로는 뜸 (6m 이상), 보신각 바로 위엔 안 놓임", () => {
    for (let id = 1; id <= 300; id++) {
      for (const top of [desktopTop, phoneTop]) {
        const s = skySlot(id, top);
        expect(s.y).toBeGreaterThanOrEqual(SKY_LANTERN_AREA.minHeight);
        expect(overBellPavilion(s.x, s.z)).toBe(false);
      }
    }
  });

  it("이웃한 소원 50개가 한곳에 뭉치지 않음 (가로 범위가 넓게 퍼짐)", () => {
    const xs = Array.from({ length: 50 }, (_, i) => skySlot(i + 1, phoneTop).x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(SKY_LANTERN_AREA.maxRadius);
  });
});

describe("내 등불 떠오르기", () => {
  const slot = skySlot(7, phoneTop);

  it("소원등 광장 위에서 출발", () => {
    const p = risingPosition(slot, 0);
    expect(p.x).toBeCloseTo(SKY_DECK.center[0]);
    expect(p.z).toBeCloseTo(SKY_DECK.center[1]);
    expect(p.done).toBe(false);
  });

  it("시간이 지나면 하늘 자리에 도착", () => {
    const end = risingPosition(slot, RISE_SECONDS);
    expect(end.done).toBe(true);
    expect(end.x).toBeCloseTo(slot.x);
    expect(end.y).toBeCloseTo(slot.y);
    expect(end.z).toBeCloseTo(slot.z);
  });
});

describe("폰에서 위쪽 버튼 줄 피하기", () => {
  it("좁은 화면(폰)만 버튼 줄만큼 내리고, PC 는 그대로", () => {
    expect(topUiOffsetPx(390)).toBe(TOP_UI_SAFE_PX);
    expect(topUiOffsetPx(767)).toBe(TOP_UI_SAFE_PX);
    expect(topUiOffsetPx(768)).toBe(0);
    expect(topUiOffsetPx(1440)).toBe(0);
  });

  it("폰에서 가장 높은 등불도 버튼 줄 아래 각도 (여유 포함)", () => {
    const fov = cameraFovFor(390 / 844);
    const limit = elevationBelowTopDeg(fov, 844, topUiOffsetPx(390));
    expect(maxElevationDeg(limit)).toBeLessThan(limit);
    expect(maxElevationDeg(limit)).toBeGreaterThan(SKY_LANTERN_AREA.minElevationDeg + 5); // 하늘 띠는 넉넉히 남음
  });
});

describe("하늘 등불이 한곳에 몰리지 않음", () => {
  it("보신각 위에 걸린 등불도 한 줄에 모이지 않고, 보신각 12m 안은 3분의 1 아래", () => {
    const slots = Array.from({ length: 300 }, (_, i) => skySlot(i + 1, 10));
    for (const s of slots) expect(overBellPavilion(s.x, s.z)).toBe(false);
    const zCounts = new Map<string, number>();
    for (const s of slots) zCounts.set(s.z.toFixed(2), (zCounts.get(s.z.toFixed(2)) ?? 0) + 1);
    expect(Math.max(...zCounts.values())).toBeLessThan(5);
    const nearBell = slots.filter((s) => Math.hypot(s.x - BELL_PLACE.center[0], s.z - BELL_PLACE.center[1]) < 12).length;
    expect(nearBell).toBeLessThan(100);
    // 돌 광장 바로 위는 비움 (둘레에만)
    for (const s of slots) expect(Math.hypot(s.x - PLAZA.center[0], s.z - PLAZA.center[1])).toBeGreaterThanOrEqual(PLAZA_CLEAR - 1e-6);
  });
});
