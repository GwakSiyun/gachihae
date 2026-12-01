"use client";

// 붉은 아치 다리 — 콘셉트 이미지처럼 강을 건너 보신각으로 가는 다리
// 나무 디딤판이 아치를 따라 오르내리고, 양옆에 붉은 난간(기둥·가로대)과 기둥마다 눈 모자
// 길이 방향 = z (돌 광장 → 보신각). 외부 파일 없음
import { useMemo } from "react";
import { bridge, bridgeArchY } from "./riverLayout";
import { PALETTE } from "./palette";

const PLANK = "#8a5a3a";
const RAIL = "#b0402f";
const SNOW = PALETTE.snow;
const PEAK = 0.9; // 아치 가운데 높이
const PLANKS = 11;
const POSTS = 6;

export default function ArchBridge(): React.ReactNode {
  const b = useMemo(() => bridge(), []);
  const half = b.length / 2;

  // 디딤판: 아치를 따라 놓고 기울기만큼 돌림
  const planks = useMemo(
    () =>
      Array.from({ length: PLANKS }, (_, i) => {
        const t = -1 + (2 * (i + 0.5)) / PLANKS;
        const z = t * half;
        const y = bridgeArchY(t, PEAK);
        const slope = (-2 * PEAK * t) / half; // dy/dz
        return { z, y, tilt: Math.atan(slope) };
      }),
    [half],
  );
  const posts = useMemo(
    () =>
      Array.from({ length: POSTS }, (_, i) => {
        const t = -1 + (2 * i) / (POSTS - 1);
        return { z: t * half * 0.96, y: bridgeArchY(t * 0.96, PEAK) };
      }),
    [half],
  );
  const plankLen = (b.length / PLANKS) * 1.08;
  const side = b.width / 2;

  return (
    <group position={[b.center[0], 0.08, b.center[1]]}>
      {planks.map((p) => (
        <mesh key={`p${p.z}`} position={[0, p.y + 0.06, p.z]} rotation={[-p.tilt, 0, 0]}>
          <boxGeometry args={[b.width, 0.12, plankLen]} />
          <meshLambertMaterial color={PLANK} />
        </mesh>
      ))}
      {/* 디딤판 위 가운데 눈 */}
      {planks.map((p) => (
        <mesh key={`s${p.z}`} position={[0, p.y + 0.135, p.z]} rotation={[-p.tilt, 0, 0]}>
          <boxGeometry args={[b.width * 0.6, 0.03, plankLen]} />
          <meshLambertMaterial color={SNOW} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * side, 0, 0]}>
          {/* 난간 기둥 + 눈 모자 */}
          {posts.map((p) => (
            <group key={p.z} position={[0, p.y, p.z]}>
              <mesh position={[0, 0.45, 0]}>
                <boxGeometry args={[0.14, 0.75, 0.14]} />
                <meshLambertMaterial color={RAIL} />
              </mesh>
              <mesh position={[0, 0.86, 0]}>
                <boxGeometry args={[0.2, 0.07, 0.2]} />
                <meshLambertMaterial color={SNOW} />
              </mesh>
            </group>
          ))}
          {/* 기둥 사이 가로대 (아치 따라 기울임) */}
          {posts.slice(0, -1).map((p, i) => {
            const q = posts[i + 1];
            if (!q) return null;
            const dz = q.z - p.z;
            const dy = q.y - p.y;
            return (
              <mesh
                key={`r${p.z}`}
                position={[0, (p.y + q.y) / 2 + 0.7, (p.z + q.z) / 2]}
                rotation={[-Math.atan2(dy, dz), 0, 0]}
              >
                <boxGeometry args={[0.1, 0.1, Math.hypot(dz, dy)]} />
                <meshLambertMaterial color={RAIL} />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
}
