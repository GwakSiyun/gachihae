"use client";

// 등 불빛 번짐 — 카메라를 늘 마주 보는 사각형에 원형 감쇠를 셰이더로 계산 (이미지 텍스처·진짜 조명 없음 → 폰에서 가벼움)
// 섞기: 색은 뒤 화면에 더하고(빛), 투명도(알파)는 뒤 화면 그대로 둔다.
// 예전 AdditiveBlending 은 알파까지 1로 덮어써서, 배경이 투명한 화면(미리보기 — CSS 하늘)에선 사각형 판이 검은 네모로 보였다.
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { currentSunrise } from "@/lib/sunrise/sunrise";
import { AddEquation, Color, CustomBlending, OneFactor, ZeroFactor, type Mesh, type ShaderMaterial } from "three";

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const fragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uStrength;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float a = clamp(1.0 - d, 0.0, 1.0);
    gl_FragColor = vec4(uColor * a * a * uStrength, 1.0);
  }
`;

interface GlowProps {
  position: readonly [number, number, number];
  size?: number;
  color?: string;
  strength?: number;
}

export default function Glow({ position, size = 1.2, color = "#ff9e4d", strength = 0.8 }: GlowProps): React.ReactNode {
  const mesh = useRef<Mesh>(null);
  const material = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(() => ({ uColor: { value: new Color(color) }, uStrength: { value: strength } }), [color, strength]);
  useFrame(({ camera }): void => {
    mesh.current?.quaternion.copy(camera.quaternion);
    // 낮엔 불빛 번짐이 밝은 하늘 아래서 뿌옇게 번져 보이니 해가 뜬 만큼 약하게
    const u = material.current?.uniforms.uStrength;
    if (u) u.value = strength * (1 - 0.65 * currentSunrise(Date.now()));
  });
  return (
    <mesh ref={mesh} position={[position[0], position[1], position[2]]} scale={size}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={material}
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        blending={CustomBlending}
        blendEquation={AddEquation}
        blendSrc={OneFactor}
        blendDst={OneFactor}
        blendSrcAlpha={ZeroFactor}
        blendDstAlpha={OneFactor}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}
