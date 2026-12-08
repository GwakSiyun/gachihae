"use client";

// 돌길 한 토막 — 납작한 판 대신 크기·모양이 제각각인 돌을 맞춰 깐 길(판석 포장). 돌 모양은 stonePathLayout (순수 함수).
// 돌 전체를 하나의 메시로 합치고(돌 수백 개여도 그리기 한 번), 돌마다 모서리를 살짝 깎아(모따기) 윗면과 옆면 빛이 달라 돌 같아 보이게 한다.
// 돌 꼭대기 높이는 예전 판 윗면과 같게(PATH_TOP) 두고, 돌 사이 틈은 더 낮은 어두운 바닥판이 채운다.
import { useMemo } from "react";
import { BufferAttribute, BufferGeometry, Color } from "three";
import { PALETTE } from "./palette";
import { PATH_TOP, stonePathStones, type Point, type Stone } from "./stonePathLayout";

/** 틈을 채우는 바닥판 윗면 — 돌 꼭대기(PATH_TOP)보다 5cm 낮게 */
const BED_TOP = PATH_TOP - 0.05;
const BED_THICKNESS = 0.04;
/** 모서리 깎기: 높이와 안쪽으로 들어가는 비율 */
const BEVEL_HEIGHT = 0.02;
const BEVEL_SHRINK = 0.86;
/** 돌 옆면이 내려가는 깊이(바닥판 속에 묻힘) */
const STONE_BOTTOM = BED_TOP - 0.01;

interface Mesh3 {
  position: number[];
  normal: number[];
  color: number[];
}

function pushTriangle(m: Mesh3, a: readonly number[], b: readonly number[], c: readonly number[], n: readonly number[], color: Color): void {
  // 삼각형 바깥쪽이 n 방향을 보게 감는 순서를 맞춤 (뒤집혀 있으면 b·c 교환)
  const ux = (b[0] ?? 0) - (a[0] ?? 0);
  const uy = (b[1] ?? 0) - (a[1] ?? 0);
  const uz = (b[2] ?? 0) - (a[2] ?? 0);
  const vx = (c[0] ?? 0) - (a[0] ?? 0);
  const vy = (c[1] ?? 0) - (a[1] ?? 0);
  const vz = (c[2] ?? 0) - (a[2] ?? 0);
  const cross = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  const flip = (cross[0] ?? 0) * (n[0] ?? 0) + (cross[1] ?? 0) * (n[1] ?? 0) + (cross[2] ?? 0) * (n[2] ?? 0) < 0;
  const [p1, p2] = flip ? [c, b] : [b, c];
  for (const p of [a, p1, p2]) {
    m.position.push(p[0] ?? 0, p[1] ?? 0, p[2] ?? 0);
    m.normal.push(n[0] ?? 0, n[1] ?? 0, n[2] ?? 0);
    m.color.push(color.r, color.g, color.b);
  }
}

function addStone(m: Mesh3, stone: Stone, base: Color): void {
  const pts: readonly Point[] = stone.points;
  const color = new Color().copy(base).multiplyScalar(stone.shade);
  const top = PATH_TOP - stone.drop;
  const rimY = top - BEVEL_HEIGHT;
  let cx = 0;
  let cz = 0;
  for (const p of pts) {
    cx += p[0];
    cz += p[1];
  }
  cx /= pts.length;
  cz /= pts.length;
  const topPts = pts.map((p): Point => [cx + (p[0] - cx) * BEVEL_SHRINK, cz + (p[1] - cz) * BEVEL_SHRINK]);
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    const p = pts[i] as Point;
    const q = pts[j] as Point;
    const tp = topPts[i] as Point;
    const tq = topPts[j] as Point;
    const dx = q[0] - p[0];
    const dz = q[1] - p[1];
    const len = Math.hypot(dx, dz) || 1;
    // 반시계 방향 다각형의 바깥쪽
    const ox = dz / len;
    const oz = -dx / len;
    // 윗면
    pushTriangle(m, [cx, top, cz], [tp[0], top, tp[1]], [tq[0], top, tq[1]], [0, 1, 0], color);
    // 깎은 모서리(비스듬한 면)
    const bn = [ox * 0.707, 0.707, oz * 0.707];
    pushTriangle(m, [tp[0], top, tp[1]], [tq[0], top, tq[1]], [q[0], rimY, q[1]], bn, color);
    pushTriangle(m, [tp[0], top, tp[1]], [q[0], rimY, q[1]], [p[0], rimY, p[1]], bn, color);
    // 옆면
    const sn = [ox, 0, oz];
    pushTriangle(m, [p[0], rimY, p[1]], [q[0], rimY, q[1]], [q[0], STONE_BOTTOM, q[1]], sn, color);
    pushTriangle(m, [p[0], rimY, p[1]], [q[0], STONE_BOTTOM, q[1]], [p[0], STONE_BOTTOM, p[1]], sn, color);
  }
}

export function makeStonePathGeometry(stones: readonly Stone[]): BufferGeometry {
  const m: Mesh3 = { position: [], normal: [], color: [] };
  const base = new Color(PALETTE.path);
  for (const stone of stones) addStone(m, stone, base);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(m.position), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(m.normal), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(m.color), 3));
  return g;
}

interface StonePathProps {
  /** 길 가운데 (x, z) */
  center: readonly [number, number];
  rotationY: number;
  width: number;
  length: number;
  /** 돌 모양을 정하는 값 — 길마다 다르게 */
  seed: number;
}

export default function StonePath({ center, rotationY, width, length, seed }: StonePathProps): React.ReactNode {
  const geometry = useMemo((): BufferGeometry => makeStonePathGeometry(stonePathStones(width, length, seed)), [width, length, seed]);

  return (
    <group position={[center[0], 0, center[1]]} rotation={[0, rotationY, 0]}>
      <mesh position={[0, BED_TOP - BED_THICKNESS / 2, 0]}>
        <boxGeometry args={[width, BED_THICKNESS, length]} />
        <meshLambertMaterial color={PALETTE.pathGap} />
      </mesh>
      <mesh geometry={geometry}>
        <meshLambertMaterial vertexColors />
      </mesh>
    </group>
  );
}
