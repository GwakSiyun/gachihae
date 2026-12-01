import { describe, expect, it } from "vitest";
import { LAMP_RADIUS, PILLAR_RADIUS, PILLAR_SPOTS, ROOF, eaveLamps, eaveUndersideY } from "./pavilionLayout";

describe("처마 등", () => {
  const lamps = eaveLamps();

  it("네 귀퉁이에 하나씩", () => {
    expect(lamps).toHaveLength(4);
  });

  it("줄이 처마 밑까지 이어짐 (공중에 뜨지 않음) — 길이는 양수, 줄 끝이 지붕 밑면과 같은 높이", () => {
    for (const { position, cordLength } of lamps) {
      expect(cordLength).toBeGreaterThan(0.1);
      const [x, y, z] = position;
      expect(y + 0.25 + cordLength).toBeCloseTo(eaveUndersideY(x, z));
    }
  });

  it("지붕 처마 안쪽에 매달림 (처마 밖 허공 아님)", () => {
    for (const { position } of lamps) {
      expect(Math.abs(position[0])).toBeLessThan(ROOF.width / 2);
      expect(Math.abs(position[2])).toBeLessThan(ROOF.depth / 2);
    }
  });

  it("기둥과 겹치지 않음 (가장 가까운 기둥과 반지름 합 + 1m 이상)", () => {
    for (const { position } of lamps) {
      const nearest = Math.min(...PILLAR_SPOTS.map(([px, pz]) => Math.hypot(position[0] - px, position[2] - pz)));
      expect(nearest).toBeGreaterThan(PILLAR_RADIUS + LAMP_RADIUS + 1);
    }
  });
});
