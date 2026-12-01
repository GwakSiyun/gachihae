// 한옥 기와지붕(팔작지붕 느낌) 모양 — 순수 계산은 테스트 대상, 메시 생성은 three.js
// 지붕 바닥(처마) 사각형을 (u, v) ∈ [-1, 1]² 로 보고 높이를 정한다.
// - 가운데 용마루: 가로(x) 방향으로 길게 평평한 선
// - 면은 오목하게 휘어 내려옴 (기와지붕 곡선)
// - 네 귀퉁이 처마 끝은 위로 들림 (추녀)

import { BufferGeometry, PlaneGeometry } from "three";

export interface RoofShape {
  /** 처마 가로·세로 (m) */
  width: number;
  depth: number;
  /** 용마루 높이 (처마 기준) */
  height: number;
  /** 용마루가 가로 폭에서 차지하는 비율 0~1 */
  ridge: number;
  /** 귀퉁이 들림 높이 */
  cornerLift: number;
  /** 면이 오목한 정도 (1 = 직선, 클수록 오목) */
  curve: number;
}

/**
 * 용마루(지붕 꼭대기 평평한 선)의 실제 길이 — 처마 가로폭의 절반 × ridge 비율 × 양쪽.
 * (예전엔 절반이 아니라 전체 폭으로 계산해 두 배 길어져, 지붕 밖으로 삐져나와 떠 보였다)
 */
export function ridgeLength(shape: RoofShape): number {
  return (shape.width / 2) * shape.ridge * 2;
}

/** (u, v) 위치의 지붕 높이 — 처마 가장자리 0, 용마루 height, 귀퉁이는 cornerLift 만큼 더 들림 */
export function roofHeight(u: number, v: number, shape: RoofShape): number {
  const au = Math.min(1, Math.abs(u));
  const av = Math.min(1, Math.abs(v));
  // 용마루 구간(|u| ≤ ridge)에선 가로 방향 거리를 0으로 → 가로로 평평한 선
  const du = Math.max(0, (au - shape.ridge) / (1 - shape.ridge));
  const edge = Math.max(du, av); // 0 = 용마루, 1 = 처마
  const body = shape.height * Math.pow(1 - edge, shape.curve);
  const lift = shape.cornerLift * Math.pow(au * av, 3);
  return body + lift;
}

/**
 * 지붕 면 메시 — 각진 면(flat shading)이 기와 줄처럼 보이도록 격자를 너무 촘촘히 하지 않는다.
 * coverage < 1 이면 같은 지붕 곡면의 안쪽 일부만 만든다 (지붕 위 눈 덮개용 — 곡면이 정확히 겹쳐서 파묻히지 않음).
 */
export function makeRoofGeometry(shape: RoofShape, segments: number = 14, coverage: number = 1, lift: number = 0): BufferGeometry {
  const g = new PlaneGeometry(shape.width * coverage, shape.depth * coverage, segments, segments);
  g.rotateX(-Math.PI / 2);
  const pos = g.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) / (shape.width / 2);
    const v = pos.getZ(i) / (shape.depth / 2);
    pos.setY(i, roofHeight(u, v, shape) + lift);
  }
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  g.dispose();
  return flat;
}
