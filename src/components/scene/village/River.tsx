"use client";

// 강 — 부드러운 곡선(RIVER_CURVE)을 따라 깐 띠 두 장: 아래 넓은 돌 테두리(강가) + 위 물(잔물결 셰이더).
// 반사·텍스처 없음 (폰 성능). 물은 짙은 남색 위로 줄무늬 반짝임만 흘러간다.
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { BufferGeometry, DoubleSide, Float32BufferAttribute, type ShaderMaterial } from "three";
import { RIVER_BANK, RIVER_CURVE, RIVER_WIDTH } from "./riverLayout";
import { PALETTE } from "./palette";

const BANK = PALETTE.riverBank;

/** 가운데 선 양옆으로 half 만큼 벌린 띠 (uv.y = 강 따라 0→1) */
function makeRibbon(half: number, y: number): BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const n = RIVER_CURVE.length;
  for (let i = 0; i < n; i++) {
    const p = RIVER_CURVE[i];
    const prev = RIVER_CURVE[Math.max(0, i - 1)];
    const next = RIVER_CURVE[Math.min(n - 1, i + 1)];
    if (!p || !prev || !next) continue;
    const dx = next[0] - prev[0];
    const dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;
    positions.push(p[0] + nx * half, y, p[1] + nz * half, p[0] - nx * half, y, p[1] - nz * half);
    uvs.push(0, i / (n - 1), 1, i / (n - 1));
  }
  const index: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const a = i * 2;
    index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

const waterVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const waterFragment = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vec3 deep = vec3(0.2, 0.2, 0.46);
    vec3 shine = vec3(0.62, 0.56, 0.92);
    float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
    float ripple = sin(vUv.y * 70.0 - uTime * 1.4 + sin(vUv.x * 9.0 + uTime * 0.3) * 1.6);
    float glint = smoothstep(0.9, 1.0, ripple) * 0.5 * edge;
    vec3 color = mix(deep * 0.85, deep, edge);
    gl_FragColor = vec4(mix(color, shine, glint), 1.0);
  }
`;

export default function River(): React.ReactNode {
  const bank = useMemo(() => makeRibbon(RIVER_WIDTH / 2 + RIVER_BANK, 0.03), []);
  const water = useMemo(() => makeRibbon(RIVER_WIDTH / 2, 0.05), []);
  const material = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  useFrame(({ clock }): void => {
    if (material.current) material.current.uniforms.uTime.value = clock.elapsedTime;
  });

  return (
    <>
      <mesh geometry={bank}>
        <meshLambertMaterial color={BANK} side={DoubleSide} />
      </mesh>
      <mesh geometry={water}>
        <shaderMaterial ref={material} vertexShader={waterVertex} fragmentShader={waterFragment} uniforms={uniforms} side={DoubleSide} />
      </mesh>
    </>
  );
}
