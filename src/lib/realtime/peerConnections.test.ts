import { beforeEach, describe, expect, it } from "vitest";
import { addConnection, clearConnections, dropConnection, followPose } from "./peerConnections";

const atBell = { x: 0, z: -20, facing: 0 };
const atSpawn = { x: 0, z: 2, facing: 0 };

describe("한 사람이 탭을 여러 개 연 경우", () => {
  beforeEach(() => clearConnections());

  it("가만히 있는 다른 탭의 위치는 따라가지 않음 (순간이동 방지)", () => {
    expect(followPose("a", "tab1", atBell)).toBe(true);
    expect(followPose("a", "tab2", atSpawn)).toBe(false);
    expect(followPose("a", "tab1", atBell)).toBe(true);
    expect(followPose("a", "tab2", atSpawn)).toBe(false);
  });

  it("다른 탭이 움직이기 시작하면 그쪽을 따라감", () => {
    followPose("a", "tab1", atBell);
    followPose("a", "tab2", atSpawn);
    expect(followPose("a", "tab2", { ...atSpawn, x: 1 })).toBe(true);
    expect(followPose("a", "tab1", atBell)).toBe(false);
  });

  it("탭 하나가 나가도 남아 있고, 마지막 탭이 나가면 지움", () => {
    addConnection("a", "tab1");
    addConnection("a", "tab2");
    expect(dropConnection("a", "tab1")).toBe(false);
    expect(dropConnection("a", "tab2")).toBe(true);
  });

  it("따라가던 탭이 나가면 남은 탭을 따라감", () => {
    addConnection("a", "tab1");
    addConnection("a", "tab2");
    followPose("a", "tab1", atBell);
    dropConnection("a", "tab1");
    expect(followPose("a", "tab2", atSpawn)).toBe(true);
  });
});
