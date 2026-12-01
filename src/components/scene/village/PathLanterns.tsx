"use client";

// 길가 석등 줄 + 바닥 불빛 원 — 전부 인스턴싱 (석등이 몇 개든 부품 수만큼만 그림)
// 석등 모양은 StoneLantern 과 같은 비율의 단순판(받침·기둥·불칸·지붕·눈). 진짜 조명 대신
// 석등 아래 눈 바닥에 주황빛 원을 그려 "불빛이 번진" 느낌을 낸다 (콘셉트 이미지의 따뜻한 빛 웅덩이).
// 불빛 원은 이미 있는 석등(보신각 앞·소원등 광장 입구)에도 같이 깐다.
import { useLayoutEffect, useMemo, useRef } from "react";
import { AddEquation, CustomBlending, Object3D, OneFactor, ZeroFactor, type InstancedMesh } from "three";
import { pathLanternSpots } from "./decorLayout";
import { PALETTE } from "./palette";
import { BELL_PLACE, BELL_TERRACE, deckEntranceLanterns, type Vec2 } from "./places";

const LAMP = "#ffcf7a";

// 바닥 불빛 원: 가운데 밝고 가장자리로 사라지는 원 (텍스처 없음). 색만 더하고 투명도는 건드리지 않음 (Glow 와 같은 섞기)
const poolVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;
const poolFragment = /* glsl */ `
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float a = clamp(1.0 - d, 0.0, 1.0);
    gl_FragColor = vec4(vec3(1.0, 0.55, 0.22) * a * a * 0.55, 1.0);
  }
`;

interface Spot3 {
  x: number;
  y: number;
  z: number;
}

function useSpots(ref: React.RefObject<InstancedMesh | null>, spots: readonly Spot3[], dy: number, flat = false): void {
  useLayoutEffect((): void => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new Object3D();
    spots.forEach((s, i) => {
      o.position.set(s.x, s.y + dy, s.z);
      o.rotation.set(flat ? -Math.PI / 2 : 0, flat ? 0 : Math.PI / 4, 0);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [ref, spots, dy, flat]);
}

export default function PathLanterns(): React.ReactNode {
  const lanterns = useMemo((): Spot3[] => pathLanternSpots().map(([x, z]) => ({ x, y: 0, z })), []);
  // 불빛 원: 새 석등 + 이미 있는 석등 (소원등 입구 2개, 보신각 축대 위 앞 2개)
  const pools = useMemo((): Spot3[] => {
    const deck = deckEntranceLanterns().map(([x, z]: Vec2): Spot3 => ({ x, y: 0, z }));
    const bell = [-2.4, 2.4].map(
      (dx): Spot3 => ({ x: BELL_PLACE.center[0] + dx, y: BELL_TERRACE.height, z: BELL_PLACE.center[1] + 6.3 }),
    );
    return [...lanterns, ...deck, ...bell];
  }, [lanterns]);

  const base = useRef<InstancedMesh>(null);
  const pillar = useRef<InstancedMesh>(null);
  const lamp = useRef<InstancedMesh>(null);
  const roof = useRef<InstancedMesh>(null);
  const snow = useRef<InstancedMesh>(null);
  const pool = useRef<InstancedMesh>(null);
  useSpots(base, lanterns, 0.1);
  useSpots(pillar, lanterns, 0.55);
  useSpots(lamp, lanterns, 1.15);
  useSpots(roof, lanterns, 1.45);
  useSpots(snow, lanterns, 1.55);
  useSpots(pool, pools, 0.12, true);

  const n = lanterns.length;
  return (
    <>
      <instancedMesh ref={base} args={[undefined, undefined, n]}>
        <cylinderGeometry args={[0.3, 0.34, 0.2, 8]} />
        <meshLambertMaterial color={PALETTE.stoneDark} flatShading />
      </instancedMesh>
      <instancedMesh ref={pillar} args={[undefined, undefined, n]}>
        <cylinderGeometry args={[0.1, 0.12, 0.7, 8]} />
        <meshLambertMaterial color={PALETTE.stone} flatShading />
      </instancedMesh>
      <instancedMesh ref={lamp} args={[undefined, undefined, n]}>
        <boxGeometry args={[0.36, 0.36, 0.36]} />
        <meshBasicMaterial color={LAMP} />
      </instancedMesh>
      <instancedMesh ref={roof} args={[undefined, undefined, n]}>
        <coneGeometry args={[0.45, 0.25, 4]} />
        <meshLambertMaterial color={PALETTE.stoneDark} flatShading />
      </instancedMesh>
      <instancedMesh ref={snow} args={[undefined, undefined, n]}>
        <coneGeometry args={[0.36, 0.2, 4]} />
        <meshLambertMaterial color={PALETTE.snow} flatShading />
      </instancedMesh>
      <instancedMesh ref={pool} args={[undefined, undefined, pools.length]} renderOrder={1}>
        <planeGeometry args={[3.2, 3.2]} />
        <shaderMaterial
          vertexShader={poolVertex}
          fragmentShader={poolFragment}
          blending={CustomBlending}
          blendEquation={AddEquation}
          blendSrc={OneFactor}
          blendDst={OneFactor}
          blendSrcAlpha={ZeroFactor}
          blendDstAlpha={OneFactor}
          transparent
          depthWrite={false}
        />
      </instancedMesh>
    </>
  );
}
