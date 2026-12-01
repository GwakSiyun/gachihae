"use client";

// 석등 하나 — 부품은 stoneLanternParts 한 곳에서 정의 (광장 석등 PathLanterns 와 같은 모양)
// 지붕돌은 4각뿔을 45° 돌려 아래 네모 칸과 모서리를 맞춘다. 불빛은 진짜 조명 없이 밝은 색 + Glow 셰이더
import Glow from "./Glow";
import { PartGeometry, PartMaterial } from "./LanternPartGeometry";
import { LANTERN_GLOW_Y, STONE_LANTERN_PARTS } from "./stoneLanternParts";

export default function StoneLantern({ position }: { position: readonly [number, number, number] }): React.ReactNode {
  return (
    <group position={[position[0], position[1], position[2]]}>
      {STONE_LANTERN_PARTS.map((part) => (
        <mesh key={part.key} position={[part.position[0], part.position[1], part.position[2]]} rotation={[0, part.rotationY ?? 0, 0]}>
          <PartGeometry part={part} />
          <PartMaterial part={part} />
        </mesh>
      ))}
      <Glow position={[0, LANTERN_GLOW_Y, 0]} size={1.4} strength={0.65} />
    </group>
  );
}
