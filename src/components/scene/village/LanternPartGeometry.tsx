"use client";

// 석등 부품 하나의 도형 + 재질 (StoneLantern·PathLanterns 공용)
import type { LanternPart } from "./stoneLanternParts";

export function PartGeometry({ part }: { part: LanternPart }): React.ReactNode {
  const a = part.args;
  switch (part.shape) {
    case "cylinder":
      return <cylinderGeometry args={[a[0], a[1], a[2], a[3]]} />;
    case "box":
      return <boxGeometry args={[a[0], a[1], a[2]]} />;
    case "cone":
      return <coneGeometry args={[a[0], a[1], a[2]]} />;
    case "ico":
      return <icosahedronGeometry args={[a[0], a[1]]} />;
  }
}

export function PartMaterial({ part }: { part: LanternPart }): React.ReactNode {
  return part.glow ? (
    <meshBasicMaterial color={part.color} />
  ) : (
    <meshLambertMaterial color={part.color} flatShading={part.flat ?? false} />
  );
}
