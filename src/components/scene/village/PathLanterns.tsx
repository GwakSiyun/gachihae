"use client";

// 광장 둘레 석등 + 바닥 불빛 원 — 전부 인스턴싱 (석등이 몇 개든 부품 수만큼만 그림)
// 석등 모양은 stoneLanternParts 한 곳의 부품 목록 그대로 → 보신각·소원등 광장 석등(StoneLantern)과 똑같음
// (예전엔 단순한 모양을 따로 만들어 광장 석등만 달라 보였다)
// 불빛: 불 칸 둘레 번짐(카메라를 향하는 판, 셰이더) + 석등 아래 눈 바닥 주황빛 원. 진짜 조명 없음
import { useLayoutEffect, useMemo, useRef } from "react";
import { AddEquation, CustomBlending, Object3D, OneFactor, ZeroFactor, type InstancedMesh } from "three";
import { pathLanternSpots } from "./decorLayout";
import { PartGeometry, PartMaterial } from "./LanternPartGeometry";
import { BELL_PLACE, BELL_TERRACE, deckEntranceLanterns, type Vec2 } from "./places";
import { LANTERN_GLOW_Y, STONE_LANTERN_PARTS, type LanternPart } from "./stoneLanternParts";

interface Spot3 {
  x: number;
  y: number;
  z: number;
}

// 색만 더하고 투명도는 건드리지 않는 섞기 (Glow 와 같음 — 투명 배경에서 검은 네모 방지)
const additive = {
  blending: CustomBlending,
  blendEquation: AddEquation,
  blendSrc: OneFactor,
  blendDst: OneFactor,
  blendSrcAlpha: ZeroFactor,
  blendDstAlpha: OneFactor,
  transparent: true,
  depthWrite: false,
} as const;

// 바닥 불빛 원: 가운데 밝고 가장자리로 사라짐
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
// 불 칸 번짐: 인스턴스 자리에서 카메라를 향해 펼친 판 (정점 셰이더에서 화면 쪽으로 펼침 — 매 프레임 회전 계산 없음)
const haloVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 center = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    center.xy += position.xy * 1.4;
    gl_Position = projectionMatrix * center;
  }
`;
const haloFragment = /* glsl */ `
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float a = clamp(1.0 - d, 0.0, 1.0);
    gl_FragColor = vec4(vec3(1.0, 0.62, 0.3) * a * a * 0.65, 1.0);
  }
`;

/** 부품 하나를 모든 석등 자리에 한 번에 */
function InstancedPart({ part, spots }: { part: LanternPart; spots: readonly Spot3[] }): React.ReactNode {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect((): void => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new Object3D();
    spots.forEach((s, i) => {
      o.position.set(s.x + part.position[0], s.y + part.position[1], s.z + part.position[2]);
      o.rotation.set(0, part.rotationY ?? 0, 0);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [part, spots]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, spots.length]}>
      <PartGeometry part={part} />
      <PartMaterial part={part} />
    </instancedMesh>
  );
}

/** 위치만 있는 판들 (불빛 원·번짐) */
function InstancedQuads({
  spots,
  dy,
  flat,
  vertexShader,
  fragmentShader,
  size,
}: {
  spots: readonly Spot3[];
  dy: number;
  flat: boolean;
  vertexShader: string;
  fragmentShader: string;
  size: number;
}): React.ReactNode {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect((): void => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new Object3D();
    spots.forEach((s, i) => {
      o.position.set(s.x, s.y + dy, s.z);
      o.rotation.set(flat ? -Math.PI / 2 : 0, 0, 0);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [spots, dy, flat]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, spots.length]} renderOrder={1} frustumCulled={false}>
      <planeGeometry args={[size, size]} />
      <shaderMaterial vertexShader={vertexShader} fragmentShader={fragmentShader} {...additive} />
    </instancedMesh>
  );
}

export default function PathLanterns(): React.ReactNode {
  const lanterns = useMemo((): Spot3[] => pathLanternSpots().map(([x, z]) => ({ x, y: 0, z })), []);
  // 바닥 불빛 원: 광장 석등 + 이미 있는 석등 (소원등 입구 2개, 보신각 축대 위 앞 2개)
  const pools = useMemo((): Spot3[] => {
    const deck = deckEntranceLanterns().map(([x, z]: Vec2): Spot3 => ({ x, y: 0, z }));
    const bell = [-2.4, 2.4].map(
      (dx): Spot3 => ({ x: BELL_PLACE.center[0] + dx, y: BELL_TERRACE.height, z: BELL_PLACE.center[1] + 6.3 }),
    );
    return [...lanterns, ...deck, ...bell];
  }, [lanterns]);

  return (
    <>
      {STONE_LANTERN_PARTS.map((part) => (
        <InstancedPart key={part.key} part={part} spots={lanterns} />
      ))}
      <InstancedQuads spots={lanterns} dy={LANTERN_GLOW_Y} flat={false} vertexShader={haloVertex} fragmentShader={haloFragment} size={1} />
      <InstancedQuads spots={pools} dy={0.12} flat vertexShader={poolVertex} fragmentShader={poolFragment} size={3.2} />
    </>
  );
}
