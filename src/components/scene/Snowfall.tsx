"use client";

// 눈 내리는 효과 — 화면 전체. 눈송이 하나하나를 GPU(꼭짓점 셰이더)가 시간으로 계산해 움직여서,
// 매 프레임 CPU가 하는 일은 시간·카메라 위치 숫자 몇 개 갱신뿐이다 (눈송이 수와 상관없이).
// 눈송이는 월드에 고정된 상자(카메라 둘레)를 떨어지다 바닥에 닿으면 위에서 다시 나타나고,
// 카메라가 움직이면 상자 밖으로 나간 눈이 반대편에서 나타나 어디서든 눈이 내린다.
import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { BufferAttribute, BufferGeometry, Points, ShaderMaterial, Vector3 } from "three";
import { currentSunrise } from "@/lib/sunrise/sunrise";
import { seeded } from "./village/decorLayout";

/** 눈이 내리는 높이(바닥 0 ~ 이 값) */
const FALL_HEIGHT = 24;
/** 카메라 둘레 상자 한 변 */
const BOX = 60;
const COUNT_DESKTOP = 3200;
const COUNT_PHONE = 1900;
const PHONE_WIDTH = 768;

const vertex = /* glsl */ `
  uniform float uTime;
  uniform vec3 uCam;
  uniform float uViewH;
  uniform float uSunrise; // 0 밤 → 1 낮. 해가 뜨면 눈이 그친다
  attribute vec4 aFlake; // x, y, z 시작 자리 + w: 눈송이마다 다른 값(속도·크기·흔들림)
  varying float vAlpha;
  const float H = ${FALL_HEIGHT.toFixed(1)};
  const float W = ${BOX.toFixed(1)};
  void main() {
    float k = aFlake.w;
    float speed = 1.0 + k * 1.3;
    float sway = sin(uTime * (0.4 + k * 0.5) + aFlake.x) * (0.5 + k);
    float x = aFlake.x + sway + uTime * 0.35; // 살짝 바람
    float y = mod(aFlake.y - uTime * speed, H);
    float z = aFlake.z + cos(uTime * (0.3 + k * 0.4) + aFlake.z) * (0.4 + k * 0.6);
    // 카메라 둘레 상자 안으로 감싸기 (월드 고정)
    vec3 p = vec3(
      uCam.x + mod(x - uCam.x + W * 0.5, W) - W * 0.5,
      y,
      uCam.z + mod(z - uCam.z + W * 0.5, W) - W * 0.5
    );
    vec4 mv = viewMatrix * vec4(p, 1.0);
    float dist = -mv.z;
    float worldSize = 0.08 + (1.0 - k) * 0.12;
    // 눈송이마다 그치는 때가 달라 한꺼번에 사라지지 않고 점점 잦아든다
    float stopAt = 0.05 + fract(k * 37.0) * 0.45;
    gl_PointSize = clamp(worldSize * projectionMatrix[1][1] * uViewH * 0.5 / max(dist, 0.1), 1.5, 14.0);
    gl_Position = projectionMatrix * mv;
    // 바닥 가까이·하늘 끝에서 서서히 사라지고, 멀리 있는 눈도 옅게
    vAlpha = smoothstep(0.0, 1.5, y) * (1.0 - smoothstep(H - 3.0, H, y)) * (1.0 - smoothstep(20.0, 48.0, dist)) * (1.0 - smoothstep(stopAt, stopAt + 0.2, uSunrise));
  }
`;
const fragment = /* glsl */ `
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = (1.0 - smoothstep(0.35, 1.0, d)) * vAlpha * 0.9;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vec3(0.96, 0.97, 1.0), a);
  }
`;

function makeSnow(count: number): BufferGeometry {
  const rand = seeded(31);
  const flakes = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    flakes[i * 4] = rand() * BOX;
    flakes[i * 4 + 1] = rand() * FALL_HEIGHT;
    flakes[i * 4 + 2] = rand() * BOX;
    flakes[i * 4 + 3] = rand();
  }
  const g = new BufferGeometry();
  g.setAttribute("aFlake", new BufferAttribute(flakes, 4));
  // 위치 속성이 없으면 그릴 점 수를 못 세므로 자리만 채운다 (실제 위치는 셰이더가 계산)
  g.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
  return g;
}

export default function Snowfall(): React.ReactNode {
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const material = useRef<ShaderMaterial>(null);
  const points = useRef<Points>(null);
  const count = size.width < PHONE_WIDTH ? COUNT_PHONE : COUNT_DESKTOP;
  const geometry = useMemo((): BufferGeometry => makeSnow(count), [count]);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uCam: { value: new Vector3() },
      uViewH: { value: 800 },
      uSunrise: { value: 0 },
    }),
    [],
  );

  useFrame(({ clock, camera }): void => {
    const m = material.current;
    if (!m) return;
    const sunrise = currentSunrise(Date.now());
    // 해가 다 뜬 낮엔 눈이 없으니 아예 그리지 않는다
    if (points.current) points.current.visible = sunrise < 0.99;
    if (m.uniforms.uSunrise) m.uniforms.uSunrise.value = sunrise;
    if (m.uniforms.uTime) m.uniforms.uTime.value = clock.elapsedTime;
    m.uniforms.uCam?.value.copy(camera.position);
    if (m.uniforms.uViewH) m.uniforms.uViewH.value = size.height * dpr;
  });

  return (
    <points ref={points} geometry={geometry} frustumCulled={false} renderOrder={3}>
      <shaderMaterial ref={material} vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} transparent depthWrite={false} />
    </points>
  );
}
