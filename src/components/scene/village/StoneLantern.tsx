"use client";

// 석등 — 받침돌 · 팔각 기둥 · 받침 · 불 켜는 칸(네 모서리 기둥 사이로 불빛) · 지붕돌(눈) · 꼭대기 구슬
// 지붕돌은 4각뿔을 45° 돌려 아래 네모 칸과 모서리를 맞춘다 (예전엔 안 맞아서 모양이 어긋나 보였음)
// 불빛은 진짜 조명 없이 밝은 색 + Glow 셰이더
import Glow from "./Glow";
import { PALETTE } from "./palette";

const STONE = PALETTE.stone;
const STONE_DARK = PALETTE.stoneDark;
const SNOW = PALETTE.snow;
const LAMP = "#ffcf7a";

export default function StoneLantern({ position }: { position: readonly [number, number, number] }): React.ReactNode {
  const quarter = Math.PI / 4;
  return (
    <group position={[position[0], position[1], position[2]]}>
      {/* 받침돌 + 눈 */}
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.34, 0.38, 0.2, 8]} />
        <meshLambertMaterial color={STONE_DARK} flatShading />
      </mesh>
      <mesh position={[0, 0.215, 0]}>
        <cylinderGeometry args={[0.3, 0.33, 0.03, 8]} />
        <meshLambertMaterial color={SNOW} />
      </mesh>
      {/* 팔각 기둥 */}
      <mesh position={[0, 0.58, 0]}>
        <cylinderGeometry args={[0.1, 0.12, 0.72, 8]} />
        <meshLambertMaterial color={STONE} flatShading />
      </mesh>
      {/* 불 칸 받침 */}
      <mesh position={[0, 0.98, 0]}>
        <boxGeometry args={[0.5, 0.09, 0.5]} />
        <meshLambertMaterial color={STONE} />
      </mesh>
      {/* 불 켜는 칸: 가운데 불빛 상자 + 네 모서리 돌기둥 → 기둥 사이로 불빛이 보임 */}
      <mesh position={[0, 1.2, 0]}>
        <boxGeometry args={[0.28, 0.32, 0.28]} />
        <meshBasicMaterial color={LAMP} />
      </mesh>
      {[
        [-0.17, -0.17],
        [0.17, -0.17],
        [-0.17, 0.17],
        [0.17, 0.17],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x ?? 0, 1.2, z ?? 0]}>
          <boxGeometry args={[0.09, 0.36, 0.09]} />
          <meshLambertMaterial color={STONE} />
        </mesh>
      ))}
      {/* 지붕돌: 얇은 판 + 낮은 4각뿔(45° 돌려 네모와 맞춤) + 눈 */}
      <mesh position={[0, 1.42, 0]}>
        <boxGeometry args={[0.66, 0.06, 0.66]} />
        <meshLambertMaterial color={STONE_DARK} />
      </mesh>
      <mesh position={[0, 1.55, 0]} rotation={[0, quarter, 0]}>
        <coneGeometry args={[0.47, 0.22, 4]} />
        <meshLambertMaterial color={STONE_DARK} flatShading />
      </mesh>
      <mesh position={[0, 1.6, 0]} rotation={[0, quarter, 0]}>
        <coneGeometry args={[0.38, 0.18, 4]} />
        <meshLambertMaterial color={SNOW} flatShading />
      </mesh>
      {/* 꼭대기 구슬 */}
      <mesh position={[0, 1.74, 0]}>
        <icosahedronGeometry args={[0.07, 0]} />
        <meshLambertMaterial color={STONE} flatShading />
      </mesh>
      <Glow position={[0, 1.2, 0]} size={1.4} strength={0.65} />
    </group>
  );
}
