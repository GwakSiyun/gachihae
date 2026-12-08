"use client";

// 하늘·안개·조명·별·해 — 평소엔 눈 오는 새벽(밤), 새해 0시에 한 번 해가 떠올라 첫날 내내 낮이다 (시각 계산은 lib/sunrise).
// 매 프레임 진행도(0 밤 · 0.5 새벽빛 · 1 낮)를 구해 색·밝기·해 높이를 바꾼다. 값은 ref 로만 바꿔 React 리렌더 없음.
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  PointsMaterial,
  ShaderMaterial,
  Vector3,
} from "three";
import {
  keyframeAt,
  currentSunrise,
  smoothstep,
  sunElevation,
} from "@/lib/sunrise/sunrise";
import { seeded } from "./village/decorLayout";

type Trio = readonly [Color, Color, Color];

/** (밤, 새벽, 낮) 색 3개 */
function trio(night: string, dawn: string, day: string): Trio {
  return [new Color(night), new Color(dawn), new Color(day)];
}

const SKY_TOP = trio("#0b1530", "#2b2f6e", "#4a90d9");
const SKY_MID = trio("#26306a", "#8a5a8e", "#86c3f0");
const SKY_HORIZON = trio("#8a4f6a", "#f06a3a", "#cfe9fb");
const SKY_GLOW = trio("#f29350", "#ff8c3c", "#fff2c8");
// 예전 밤 안개 #3a3560 은 너무 어두워 먼 산·건물이 검게 물들었다
const FOG = trio("#5b5488", "#b88aa0", "#cfe3f5");
const HEMI_SKY = trio("#e2e4ff", "#ffe6d8", "#ffffff");
const HEMI_GROUND = trio("#5d5878", "#8a7088", "#9aa8c0");
const SUN_LIGHT = trio("#ffb27a", "#ffc58a", "#fff1d6");
const HEMI_INTENSITY = [2.4, 2.6, 2.8] as const;
const SUN_INTENSITY = [1.3, 1.6, 1.9] as const;
const SUN_LIGHT_HEIGHT = [8, 10, 16] as const;

/** 두 키프레임 사이를 섞어 out 에 담는다 */
function sampleColor(out: Color, frames: Trio, progress: number): Color {
  const { segment, t } = keyframeAt(progress);
  const a = frames[segment] as Color;
  const b = frames[segment + 1] as Color;
  return out.copy(a).lerp(b, t);
}

function sampleNumber(frames: readonly [number, number, number], progress: number): number {
  const { segment, t } = keyframeAt(progress);
  const a = frames[segment] as number;
  const b = frames[segment + 1] as number;
  return a + (b - a) * t;
}

// 하늘: 안쪽에서 보는 큰 구. 높이(y)에 따라 위 → 가운데 → 지평선, 해 뜨는 쪽(-z) 지평선은 빛 번짐
const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const skyFragment = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uGlow;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uSunAmount;
  varying vec3 vDir;
  void main() {
    // 면 안쪽에서 보간되면 길이가 1보다 짧아져 해 한가운데까지 각도가 못 가까워짐 → 다시 정규화
    vec3 dir = normalize(vDir);
    float h = dir.y;
    vec3 color = mix(uHorizon, uMid, smoothstep(-0.02, 0.22, h));
    color = mix(color, uTop, smoothstep(0.22, 0.75, h));
    float front = max(dot(dir, vec3(0.0, 0.0, -1.0)), 0.0);
    float glow = pow(front, 3.0) * (1.0 - smoothstep(-0.05, 0.3, h));
    color = mix(color, uGlow, glow * 0.85);
    // 해: 하늘 안에서 그리므로 산·건물 뒤로 자연스럽게 가려지고, 빛은 가장자리가 부드럽게 번진다
    float d = acos(clamp(dot(dir, uSunDir), -1.0, 1.0));
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), uSunDir));
    vec3 upv = cross(uSunDir, right);
    // 붉게 번지는 빛무리 (해 둘레, 경계 없이 사라짐)
    float halo = exp(-d * 4.0) * 0.4 + exp(-d * 12.0) * 0.35;
    color += uSunColor * vec3(1.0, 0.5, 0.3) * halo * uSunAmount;
    // 알맹이: 또렷한 큰 원 — 위는 노랗고 아래로 갈수록 주황·붉게 (바다 위로 뜨는 해처럼)
    float disc = 1.0 - smoothstep(0.094, 0.099, d);
    float grad = clamp(0.5 + dot(dir, upv) / 0.19, 0.0, 1.0);
    vec3 discColor = mix(uSunColor * vec3(1.0, 0.42, 0.22), uSunColor, smoothstep(0.0, 0.85, grad));
    color = mix(color, discColor, disc * uSunAmount);
    gl_FragColor = vec4(color, 1.0);
  }
`;

const STAR_COUNT = 260;
const STAR_BASE_OPACITY = 0.8;
/** 해가 서 있는 방향 — 정면(-z)에서 살짝 오른쪽 */
const SUN_HIGH = new Color("#fff0b8");
const SUN_AZIMUTH = 0.3;

function makeStars(): BufferGeometry {
  const rand = seeded(7);
  const positions = new Float32Array(STAR_COUNT * 3);
  for (let i = 0; i < STAR_COUNT; i++) {
    const theta = rand() * Math.PI * 2;
    const y = 0.15 + rand() * 0.85; // 지평선 근처엔 별 없음(새벽빛)
    const r = Math.sqrt(1 - y * y);
    positions[i * 3] = Math.cos(theta) * r * 80;
    positions[i * 3 + 1] = y * 80;
    positions[i * 3 + 2] = Math.sin(theta) * r * 80;
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(positions, 3));
  return g;
}

export default function DayCycle(): React.ReactNode {
  const fog = useRef<Fog>(null);
  const hemi = useRef<HemisphereLight>(null);
  const sunLight = useRef<DirectionalLight>(null);
  const skyMaterial = useRef<ShaderMaterial>(null);
  const starMaterial = useRef<PointsMaterial>(null);
  const scratch = useRef<Color>(new Color());

  const uniforms = useMemo(
    () => ({
      uTop: { value: new Color(SKY_TOP[0]) },
      uMid: { value: new Color(SKY_MID[0]) },
      uHorizon: { value: new Color(SKY_HORIZON[0]) },
      uGlow: { value: new Color(SKY_GLOW[0]) },
      uSunDir: { value: new Vector3(0, -1, 0) },
      uSunColor: { value: new Color("#ffe6a8") },
      uSunAmount: { value: 0 },
    }),
    [],
  );
  const stars = useMemo((): BufferGeometry => makeStars(), []);

  useFrame((): void => {
    const p = currentSunrise(Date.now());
    const c = scratch.current;

    const sky = skyMaterial.current;
    if (sky) {
      sky.uniforms.uTop?.value.copy(sampleColor(c, SKY_TOP, p));
      sky.uniforms.uMid?.value.copy(sampleColor(c, SKY_MID, p));
      sky.uniforms.uHorizon?.value.copy(sampleColor(c, SKY_HORIZON, p));
      sky.uniforms.uGlow?.value.copy(sampleColor(c, SKY_GLOW, p));
    }
    fog.current?.color.copy(sampleColor(c, FOG, p));
    const h = hemi.current;
    if (h) {
      h.color.copy(sampleColor(c, HEMI_SKY, p));
      h.groundColor.copy(sampleColor(c, HEMI_GROUND, p));
      h.intensity = sampleNumber(HEMI_INTENSITY, p);
    }
    const d = sunLight.current;
    if (d) {
      d.color.copy(sampleColor(c, SUN_LIGHT, p));
      d.intensity = sampleNumber(SUN_INTENSITY, p);
      d.position.y = sampleNumber(SUN_LIGHT_HEIGHT, p);
    }
    const star = starMaterial.current;
    if (star) {
      star.opacity = STAR_BASE_OPACITY * (1 - smoothstep(0, 0.5, p));
      star.visible = star.opacity > 0.01;
    }
    // 해: 정면 지평선 아래 → 능선 위로. 낮게 떠 있을 땐 주황, 높아지면 연노랑
    const el = sunElevation(p);
    const cosEl = Math.cos(el);
    if (sky) {
      sky.uniforms.uSunDir?.value.set(Math.sin(SUN_AZIMUTH) * cosEl, Math.sin(el), -Math.cos(SUN_AZIMUTH) * cosEl);
      sky.uniforms.uSunColor?.value.copy(c.set("#ffc95a").lerp(SUN_HIGH, smoothstep(0.3, 0.9, p)));
      if (sky.uniforms.uSunAmount) sky.uniforms.uSunAmount.value = smoothstep(0.02, 0.3, p);
    }
  });

  return (
    <>
      <fog ref={fog} attach="fog" args={[FOG[0].getHex(), 30, 110]} />
      {/* three.js 조명은 물리 단위라 세기가 약 1/π로 들어감 → 예전 0.9는 언덕이 거의 검게 나왔다 */}
      {/* 거의 흰 하늘빛 + 앞 오른쪽에서 오는 주황 새벽빛 — 눈은 희게, 돌은 회색으로 (예전 라벤더빛 조명은 모든 걸 보라로 물들였다) */}
      <hemisphereLight ref={hemi} args={[HEMI_SKY[0], HEMI_GROUND[0], HEMI_INTENSITY[0]]} />
      <directionalLight ref={sunLight} color={SUN_LIGHT[0]} intensity={SUN_INTENSITY[0]} position={[12, SUN_LIGHT_HEIGHT[0], 10]} />
      <mesh>
        <sphereGeometry args={[90, 24, 12]} />
        <shaderMaterial
          ref={skyMaterial}
          vertexShader={skyVertex}
          fragmentShader={skyFragment}
          uniforms={uniforms}
          side={BackSide}
          depthWrite={false}
          fog={false}
        />
      </mesh>
      <points geometry={stars}>
        <pointsMaterial ref={starMaterial} color="#dfe6ff" size={1.6} sizeAttenuation={false} transparent opacity={STAR_BASE_OPACITY} fog={false} />
      </points>
    </>
  );
}
