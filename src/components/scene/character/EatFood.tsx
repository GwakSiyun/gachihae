"use client";

// 캐릭터가 먹을 때 손에 드는 음식 — 만두(한 입씩 작아짐) · 떡국(국자로 떠서 입으로).
// 위치는 Character 가 정해 주는 group 안 (0,0,0) = 턱 바로 앞 가슴 높이. 입은 대략 (0, 0.095, 0.03).
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import { DoubleSide } from "three";

export type FoodKind = "mandu" | "tteokguk";

/** 만두 한 입에 걸리는 시간(초) · 최대 베어 먹는 횟수 */
const BITE_SECONDS = 1.15;
const MAX_BITES = 3;
/** 국자가 그릇 → 입 → 그릇으로 한 번 오가는 시간(초) */
const SPOON_SECONDS = 1.3;

const DOUGH = "#fbf6ec";
const DOUGH_SHADE = "#efe3cc";
const BOWL = "#f4efe6";
const BOWL_RIM = "#c9a46a";
const BROTH = "#f1ead7";
const RICE_CAKE = "#fffdf6";
const EGG_YELLOW = "#f4c94a";
const EGG_WHITE = "#fff7e0";
const SCALLION = "#6fae5a";
const SEAWEED = "#2b3a2c";
const SPOON = "#d3d7de";

function Soft({ color, glow = 0.25 }: { color: string; glow?: number }): React.ReactNode {
  return <meshLambertMaterial color={color} emissive={color} emissiveIntensity={glow} />;
}

// 만두 주름 — 초승달 윗가장자리를 따라 작은 알갱이 6개
const PLEATS: readonly { x: number; y: number }[] = Array.from({ length: 6 }, (_, i) => {
  const a = Math.PI * (0.12 + (i / 5) * 0.76);
  return { x: Math.cos(a) * 0.088, y: Math.sin(a) * 0.052 };
});

function Mandu({ eating }: { eating: boolean }): React.ReactNode {
  const root = useRef<Group>(null);
  const start = useRef<number | null>(null);
  const size = useRef<number>(1);

  useFrame(({ clock }, delta): void => {
    if (!eating) {
      start.current = null;
      size.current = 1;
      return;
    }
    if (start.current === null) start.current = clock.elapsedTime;
    const bites = Math.min(MAX_BITES, Math.floor((clock.elapsedTime - start.current) / BITE_SECONDS));
    size.current += (1 - bites * 0.2 - size.current) * Math.min(1, delta * 10);
    root.current?.scale.set(size.current, size.current, size.current);
  });

  return (
    <group ref={root} rotation={[-0.25, 0, 0]}>
      {/* 몸통 — 납작한 반달 모양 */}
      <mesh scale={[1.45, 0.88, 0.62]} position={[0, -0.012, 0]}>
        <sphereGeometry args={[0.065, 18, 12]} />
        <Soft color={DOUGH} glow={0.28} />
      </mesh>
      {/* 아랫배 음영 */}
      <mesh scale={[1.3, 0.5, 0.6]} position={[0, -0.04, 0.012]}>
        <sphereGeometry args={[0.06, 14, 8]} />
        <Soft color={DOUGH_SHADE} glow={0.2} />
      </mesh>
      {/* 윗가장자리 주름 */}
      {PLEATS.map((p, i) => (
        <mesh key={i} position={[p.x, p.y - 0.008, 0.002]} scale={[1, 1.15, 0.9]}>
          <sphereGeometry args={[0.014, 8, 6]} />
          <Soft color={DOUGH} glow={0.3} />
        </mesh>
      ))}
    </group>
  );
}

// 떡국 그릇 위 고명 — [x, z, 종류]
const CAKES: readonly [number, number, number][] = [
  [-0.03, -0.02, 0.3],
  [0.025, -0.03, -0.4],
  [0.0, 0.025, 0.9],
  [-0.045, 0.02, -0.2],
  [0.045, 0.012, 0.6],
];

function Tteokguk({ eating }: { eating: boolean }): React.ReactNode {
  const spoon = useRef<Group>(null);
  const start = useRef<number | null>(null);

  useFrame(({ clock }): void => {
    const s = spoon.current;
    if (!s) return;
    if (!eating) {
      start.current = null;
      s.position.set(0.012, 0.005, 0.005);
      s.rotation.set(0, 0, 0);
      return;
    }
    if (start.current === null) start.current = clock.elapsedTime;
    const t = clock.elapsedTime - start.current;
    // 0(그릇 속) → 1(입 앞) → 0 — 부드럽게 오르내림
    const lift = (1 - Math.cos(((t % SPOON_SECONDS) / SPOON_SECONDS) * Math.PI * 2)) / 2;
    s.position.set(0.012, 0.005 + lift * 0.088, 0.005 + lift * 0.03);
    s.rotation.set(-0.5 * lift, 0, 0);
  });

  return (
    <group>
      {/* 그릇 — 속이 보이는 반구 + 금빛 테두리 */}
      <group position={[0, -0.045, 0.01]}>
        <mesh>
          <sphereGeometry args={[0.092, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshLambertMaterial color={BOWL} emissive={BOWL} emissiveIntensity={0.25} side={DoubleSide} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.092, 0.006, 6, 24]} />
          <Soft color={BOWL_RIM} glow={0.3} />
        </mesh>
        {/* 국물 */}
        <mesh position={[0, -0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.083, 20]} />
          <Soft color={BROTH} glow={0.3} />
        </mesh>
        {/* 떡 */}
        {CAKES.map(([x, z, r], i) => (
          <mesh key={i} position={[x, -0.008, z]} rotation={[0.2, r, 0]} scale={[1, 0.45, 1.25]}>
            <cylinderGeometry args={[0.02, 0.02, 0.012, 12]} />
            <Soft color={RICE_CAKE} glow={0.3} />
          </mesh>
        ))}
        {/* 달걀 지단 */}
        <mesh position={[-0.01, -0.0, 0.005]} rotation={[0, 0.5, 0]}>
          <boxGeometry args={[0.05, 0.004, 0.01]} />
          <Soft color={EGG_YELLOW} glow={0.3} />
        </mesh>
        <mesh position={[0.012, -0.0, -0.008]} rotation={[0, -0.6, 0]}>
          <boxGeometry args={[0.04, 0.004, 0.008]} />
          <Soft color={EGG_WHITE} glow={0.3} />
        </mesh>
        {/* 김 가루 · 파 */}
        {[
          [0.03, -0.034],
          [-0.02, 0.04],
          [0.055, 0.03],
        ].map(([x, z], i) => (
          <mesh key={`k${i}`} position={[x, -0.002, z]} scale={[1, 0.3, 1]}>
            <sphereGeometry args={[0.009, 6, 4]} />
            <Soft color={SEAWEED} glow={0.15} />
          </mesh>
        ))}
        {[
          [-0.05, -0.01],
          [0.01, 0.05],
          [0.04, -0.05],
        ].map(([x, z], i) => (
          <mesh key={`p${i}`} position={[x, -0.002, z]} scale={[1, 0.3, 1]}>
            <sphereGeometry args={[0.008, 6, 4]} />
            <Soft color={SCALLION} glow={0.3} />
          </mesh>
        ))}
      </group>
      {/* 국자 — 떡 한 점 떠서 입으로 */}
      <group ref={spoon} position={[0.012, 0.005, 0.005]}>
        <mesh scale={[1, 0.35, 1.3]}>
          <sphereGeometry args={[0.024, 12, 8]} />
          <Soft color={SPOON} glow={0.35} />
        </mesh>
        <mesh position={[0, 0.003, 0]} scale={[1, 0.5, 1.2]}>
          <cylinderGeometry args={[0.012, 0.012, 0.006, 8]} />
          <Soft color={RICE_CAKE} glow={0.3} />
        </mesh>
        <mesh position={[0.036, -0.02, 0.012]} rotation={[0, 0, -0.55]}>
          <capsuleGeometry args={[0.005, 0.06, 4, 8]} />
          <Soft color={SPOON} glow={0.35} />
        </mesh>
      </group>
    </group>
  );
}

export default function EatFood({ kind, eating }: { kind: FoodKind; eating: boolean }): React.ReactNode {
  return kind === "tteokguk" ? <Tteokguk eating={eating} /> : <Mandu eating={eating} />;
}
