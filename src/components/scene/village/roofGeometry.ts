// 한옥 기와지붕(팔작지붕 느낌) 모양 — 순수 계산은 테스트 대상, 메시 생성은 three.js
// 지붕 바닥(처마) 사각형을 (u, v) ∈ [-1, 1]² 로 보고 높이를 정한다.
// - 가운데 용마루: 가로(x) 방향으로 길게 평평한 선
// - 면은 오목하게 휘어 내려옴 (기와지붕 곡선)
// - 네 귀퉁이 처마 끝은 위로 들림 (추녀)

import { BufferGeometry, Color, ExtrudeGeometry, Float32BufferAttribute, PlaneGeometry, Shape } from "three";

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

/** (u, v) 가 용마루(0)에서 처마(1)까지 어디쯤인지 */
export function roofEdge(u: number, v: number, shape: RoofShape): number {
  const au = Math.min(1, Math.abs(u));
  const av = Math.min(1, Math.abs(v));
  // 용마루 구간(|u| ≤ ridge)에선 가로 방향 거리를 0으로 → 가로로 평평한 선
  const du = Math.max(0, (au - shape.ridge) / (1 - shape.ridge));
  return Math.max(du, av);
}

/** (u, v) 위치의 지붕 높이 — 처마 가장자리 0, 용마루 height, 귀퉁이는 cornerLift 만큼 더 들림 */
export function roofHeight(u: number, v: number, shape: RoofShape): number {
  const au = Math.min(1, Math.abs(u));
  const av = Math.min(1, Math.abs(v));
  const edge = roofEdge(u, v, shape); // 0 = 용마루, 1 = 처마
  const body = shape.height * Math.pow(1 - edge, shape.curve);
  // 귀퉁이로 갈수록 서서히 들림 (제곱 — 세제곱이면 끝에서만 갈고리처럼 확 꺾여 중국식 처마처럼 보였다)
  const lift = shape.cornerLift * Math.pow(au * av, 2);
  return body + lift;
}

/** 면의 가운데가 이 값보다 용마루 쪽이면 눈, 아니면 기와 (처마 둘레에 기와 띠가 남음) */
export function isSnowFace(u: number, v: number, shape: RoofShape, snowLine: number): boolean {
  return roofEdge(u, v, shape) < snowLine;
}

/**
 * 지붕 면 메시 — 각진 면(flat shading)이 기와 줄처럼 보이도록 격자를 너무 촘촘히 하지 않는다.
 * coverage < 1 이면 같은 지붕 곡면의 안쪽 일부만 만든다.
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

/** -1~1 을 segments 칸으로 나눈 값 + 꼭 들어가야 할 값(눈 경계선 등)을 합쳐 정렬 — 경계선이 격자선 위에 오게 */
export function axisCoords(segments: number, extras: readonly number[]): number[] {
  const round = (n: number): number => Number(n.toFixed(6));
  const must = new Set(extras.filter((e) => e > -1 && e < 1).map(round));
  must.add(-1);
  must.add(1);
  const values = new Set<number>(must);
  for (let i = 0; i <= segments; i++) {
    const v = round(-1 + (2 * i) / segments);
    // 꼭 들어갈 값과 너무 가까운(0.02 미만) 균일 격자 값은 빼서 아주 얇은 띠 면이 안 생기게
    if ([...must].every((m) => Math.abs(m - v) >= 0.02)) values.add(v);
  }
  return [...values].sort((a, b) => a - b);
}

/**
 * 눈 덮인 지붕 — 한 장의 곡면에 면마다 색(눈/기와)을 칠한다.
 * - 예전 1: 기와 위에 눈 판을 한 장 더 얹었더니 두 판 격자가 달라 기와가 눈을 뚫고 나왔다(검은 구멍).
 * - 예전 2: 균일 격자에 면마다 색을 칠했더니 경계선이 격자 대각선을 따라 톱니처럼 보였다.
 * → 눈 경계선(용마루~처마 비율 snowLine)이 정확히 격자선 위에 오도록 격자를 만들어, 경계가 곧은 선이 되게 한다.
 */
export function makeSnowyRoofGeometry(
  shape: RoofShape,
  segments: number,
  snowLine: number,
  snowColor: string,
  tileColor: string,
): BufferGeometry {
  // 눈 경계: |v| = snowLine, |u| = ridge + snowLine × (1 - ridge). 용마루 끝(|u| = ridge)도 격자선에
  const uLine = shape.ridge + snowLine * (1 - shape.ridge);
  const us = axisCoords(segments, [-uLine, uLine, -shape.ridge, shape.ridge]);
  const vs = axisCoords(segments, [-snowLine, snowLine]);
  const snow = new Color(snowColor);
  const tile = new Color(tileColor);
  const positions: number[] = [];
  const colors: number[] = [];
  const point = (u: number, v: number): [number, number, number] => [
    (u * shape.width) / 2,
    roofHeight(u, v, shape),
    (v * shape.depth) / 2,
  ];
  for (let j = 0; j < vs.length - 1; j++) {
    for (let i = 0; i < us.length - 1; i++) {
      const u0 = us[i] ?? 0;
      const u1 = us[i + 1] ?? 0;
      const v0 = vs[j] ?? 0;
      const v1 = vs[j + 1] ?? 0;
      const a = point(u0, v0);
      const b = point(u1, v0);
      const c = point(u1, v1);
      const d = point(u0, v1);
      // 위에서 볼 때 반시계 방향(윗면이 앞면): a → d → c, a → c → b
      positions.push(...a, ...d, ...c, ...a, ...c, ...b);
      const color = isSnowFace((u0 + u1) / 2, (v0 + v1) / 2, shape, snowLine) ? snow : tile;
      for (let k = 0; k < 6; k++) colors.push(color.r, color.g, color.b);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

export interface RidgeShape {
  /** 용마루 길이 (ridgeLength 와 같게) */
  length: number;
  /** 가운데 높이 */
  baseHeight: number;
  /** 양 끝이 휘어 오르는 높이 */
  rise: number;
  /** 두께 */
  thickness: number;
}

/**
 * 용마루 윗선 높이 — 가운데가 가장 낮고 양 끝으로 갈수록 부드럽게 휘어 오름 (한옥 용마루 곡선).
 * 예전엔 직선 상자 + 양 끝 세로 장식이라 |_| 모양으로 보였다.
 */
export function ridgeTopY(x: number, ridge: RidgeShape): number {
  const t = Math.min(1, Math.abs(x) / (ridge.length / 2));
  return ridge.baseHeight + ridge.rise * Math.pow(t, 2.4);
}

/** 용마루 위 눈 — 윗선 곡선을 따라 얹은 얇은 띠 */
export function makeRidgeCapGeometry(ridge: RidgeShape, capHeight: number, segments: number = 16): BufferGeometry {
  const half = ridge.length / 2;
  const shape = new Shape();
  shape.moveTo(-half, ridgeTopY(-half, ridge));
  for (let i = 0; i <= segments; i++) {
    const x = -half + (ridge.length * i) / segments;
    shape.lineTo(x, ridgeTopY(x, ridge) + capHeight);
  }
  for (let i = segments; i >= 0; i--) {
    const x = -half + (ridge.length * i) / segments;
    shape.lineTo(x, ridgeTopY(x, ridge));
  }
  shape.closePath();
  const depth = ridge.thickness + 0.04;
  const g = new ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return g;
}

/** 용마루 메시 — 바닥은 지붕 꼭대기에 평평하게 붙고 윗선만 곡선인 판을 두께만큼 밀어냄 */
export function makeRidgeGeometry(ridge: RidgeShape, segments: number = 16): BufferGeometry {
  const half = ridge.length / 2;
  const shape = new Shape();
  shape.moveTo(-half, 0);
  shape.lineTo(half, 0);
  for (let i = segments; i >= 0; i--) {
    const x = -half + (ridge.length * i) / segments;
    shape.lineTo(x, ridgeTopY(x, ridge));
  }
  shape.closePath();
  const g = new ExtrudeGeometry(shape, { depth: ridge.thickness, bevelEnabled: false });
  g.translate(0, 0, -ridge.thickness / 2);
  return g;
}
