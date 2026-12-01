"use client";

// 돌 축대·계단 — 마을 공용 (보신각 축대, 소원등 광장 계단 등). 기본 도형, 외부 파일 없음
// 계단은 로컬 z=0 이 윗단(축대 가장자리), +z 로 갈수록 내려가 바닥에 닿는다.
import { STEP, stepsFor } from "./places";
import { PALETTE } from "./palette";

const STONE = PALETTE.stone;
const STONE_DARK = PALETTE.stoneDark;
const CAP = PALETTE.stoneCap;
const SNOW = PALETTE.snow;

interface StairsProps {
  /** 오를 높이 */
  height: number;
  width: number;
}

/** 바닥에서 height 까지 오르는 돌계단 (디딤돌마다 눈) */
export function Stairs({ height, width }: StairsProps): React.ReactNode {
  const steps = stepsFor(height);
  return (
    <group>
      {Array.from({ length: steps }, (_, k) => {
        // k = 0 이 맨 아랫단 (가장 바깥)
        const top = Math.min(height, (k + 1) * STEP.height);
        const z = (steps - k - 0.5) * STEP.depth;
        return (
          <group key={k}>
            <mesh position={[0, top / 2, z]}>
              <boxGeometry args={[width, top, STEP.depth]} />
              <meshLambertMaterial color={STONE} flatShading />
            </mesh>
            <mesh position={[0, top + 0.025, z]}>
              <boxGeometry args={[width, 0.05, STEP.depth]} />
              <meshLambertMaterial color={SNOW} />
            </mesh>
          </group>
        );
      })}
      {/* 계단 양옆 낮은 돌 난간 */}
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          position={[s * (width / 2 + 0.12), height / 2, (steps * STEP.depth) / 2]}
          rotation={[Math.atan2(height, steps * STEP.depth), 0, 0]}
        >
          <boxGeometry args={[0.24, 0.24, Math.hypot(height, steps * STEP.depth)]} />
          <meshLambertMaterial color={STONE_DARK} />
        </mesh>
      ))}
    </group>
  );
}

interface StoneTerraceProps {
  halfWidth: number;
  /** 중심에서 뒤(-z)·앞(+z)까지 */
  back: number;
  front: number;
  height: number;
}

/** 네모난 돌 축대 — 돌벽 + 밝은 갓돌 테두리 + 윗면 눈 */
export function StoneTerrace({ halfWidth, back, front, height }: StoneTerraceProps): React.ReactNode {
  const depth = back + front;
  const zCenter = (front - back) / 2;
  return (
    <group>
      <mesh position={[0, height / 2, zCenter]}>
        <boxGeometry args={[halfWidth * 2, height, depth]} />
        <meshLambertMaterial color={STONE_DARK} flatShading />
      </mesh>
      {/* 벽 중간 돌 줄눈 느낌의 띠 */}
      <mesh position={[0, height * 0.45, zCenter]}>
        <boxGeometry args={[halfWidth * 2 + 0.04, 0.06, depth + 0.04]} />
        <meshLambertMaterial color={STONE} />
      </mesh>
      <mesh position={[0, height - 0.06, zCenter]}>
        <boxGeometry args={[halfWidth * 2 + 0.2, 0.14, depth + 0.2]} />
        <meshLambertMaterial color={CAP} />
      </mesh>
      <mesh position={[0, height + 0.02, zCenter]}>
        <boxGeometry args={[halfWidth * 2, 0.05, depth]} />
        <meshLambertMaterial color={SNOW} />
      </mesh>
    </group>
  );
}
