import { describe, expect, it } from "vitest";
import { COLLAR_BAND, COLLAR_V, FEMALE_TOP, MALE_TOP, radiusAt, surfaceBand } from "./jeogoriLayout";

describe("몸통 높이별 반지름", () => {
  it("옆모습 점 위에선 그 반지름, 사이는 직선으로", () => {
    expect(radiusAt(MALE_TOP, 0.05)).toBeCloseTo(0.203, 6);
    expect(radiusAt(MALE_TOP, 0.13)).toBeCloseTo(0.204, 3);
  });

  it("범위 밖은 끝 반지름 (축 위 0 은 쓰지 않음)", () => {
    expect(radiusAt(MALE_TOP, -1)).toBeCloseTo(0.19, 6);
    expect(radiusAt(MALE_TOP, 9)).toBeCloseTo(0.085, 6);
    expect(radiusAt([], 0.1)).toBe(0);
  });
});

describe("V자 깃 띠", () => {
  const cases = [
    { name: "남자", profile: MALE_TOP, v: COLLAR_V.male },
    { name: "여자", profile: FEMALE_TOP, v: COLLAR_V.female },
  ];

  for (const { name, profile, v } of cases) {
    for (const part of ["over", "under"] as const) {
      it(`${name} ${part}: 색 깃·흰 동정 모두 꼭짓점이 몸통 겉면 밖 (파고들지 않음), 너무 뜨지도 않음`, () => {
        for (const width of [COLLAR_BAND.giWidth, COLLAR_BAND.dongjeongWidth]) {
        const band = surfaceBand(profile, v[part].from, v[part].to, width, COLLAR_BAND.lift);
        for (let i = 0; i < band.positions.length; i += 3) {
          const [x, y, z] = [band.positions[i], band.positions[i + 1], band.positions[i + 2]];
          const dist = Math.hypot(x, z);
          const surface = radiusAt(profile, y);
          expect(dist).toBeGreaterThan(surface - 0.002);
          expect(dist).toBeLessThan(surface + 0.012);
          expect(z).toBeGreaterThan(0); // 앞쪽
        }
        }
      });
    }
  }

  it("삼각형 수 = 칸 수 × 2, 번호는 꼭짓점 범위 안", () => {
    const band = surfaceBand(MALE_TOP, [0, 0.3], [0, 0.2], 0.02, 0.004, 8);
    expect(band.indices.length).toBe(8 * 2 * 3);
    expect(Math.max(...band.indices)).toBe(band.positions.length / 3 - 1);
  });
});
