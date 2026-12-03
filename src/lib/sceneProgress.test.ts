import { describe, expect, it } from "vitest";
import { STAGE_PROGRESS, laterStage } from "./sceneProgress";

describe("장면 준비 단계", () => {
  it("앞 단계로 되돌아가지 않음", () => {
    expect(laterStage("drawing", "mounted")).toBe("drawing");
    expect(laterStage("mounted", "ready")).toBe("ready");
  });

  it("진행 막대는 단계 순서대로 늘고 마지막은 끝까지", () => {
    expect(STAGE_PROGRESS.loading).toBeLessThan(STAGE_PROGRESS.mounted);
    expect(STAGE_PROGRESS.mounted).toBeLessThan(STAGE_PROGRESS.drawing);
    expect(STAGE_PROGRESS.ready).toBe(1);
  });
});
