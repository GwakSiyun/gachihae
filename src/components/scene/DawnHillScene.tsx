"use client";

// 빈 3D 새벽 언덕 — 폰 성능 테스트용 (v0)
// 구성: 하늘 그라데이션(셰이더 구) + 별 + 로우폴리 언덕 2겹 + 떠오르는 등불 1개
// 성능 원칙: 그림자 없음 · 텍스처 파일 없음(등불 빛만 코드로 만든 64px 캔버스) · 조명 2개 · 픽셀 비율 최대 1.5
// 에셋은 전부 코드로 만든 기본 도형 — 외부 3D 파일·라이선스 대상 없음
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  PlaneGeometry,
  Vector3,
  type Group,
  type Sprite,
} from "three";
import PerfOverlay, { PerfProbe, type PerfOverlayHandle } from "./PerfOverlay";

const SKY_TOP = new Color("#0b1530");
const SKY_MID = new Color("#26306a");
const SKY_HORIZON = new Color("#8a4f6a");
const SKY_GLOW = new Color("#f29350");
const FOG = "#3a3560";

const MAX_DPR = 1.5;
const CAMERA_TARGET = new Vector3(0, 2.4, -10);

// 하늘: 안쪽에서 보는 큰 구. 높이(y)에 따라 남색 → 보라 → 지평선, 앞쪽(해 뜨는 방향 -z) 지평선만 주황빛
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
  varying vec3 vDir;
  void main() {
    float h = vDir.y;
    vec3 color = mix(uHorizon, uMid, smoothstep(-0.02, 0.22, h));
    color = mix(color, uTop, smoothstep(0.22, 0.75, h));
    float front = max(dot(vDir, vec3(0.0, 0.0, -1.0)), 0.0);
    float glow = pow(front, 3.0) * (1.0 - smoothstep(-0.05, 0.3, h));
    color = mix(color, uGlow, glow * 0.85);
    gl_FragColor = vec4(color, 1.0);
  }
`;

function Sky(): React.ReactNode {
  const uniforms = useMemo(
    () => ({
      uTop: { value: SKY_TOP },
      uMid: { value: SKY_MID },
      uHorizon: { value: SKY_HORIZON },
      uGlow: { value: SKY_GLOW },
    }),
    [],
  );
  return (
    <mesh>
      <sphereGeometry args={[90, 24, 12]} />
      <shaderMaterial
        vertexShader={skyVertex}
        fragmentShader={skyFragment}
        uniforms={uniforms}
        side={BackSide}
        depthWrite={false}
        fog={false}
      />
    </mesh>
  );
}

/** 고정 시드 난수 — 새로고침해도 별 위치가 같게 */
function seeded(seed: number): () => number {
  let s = seed;
  return (): number => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function Stars({ count }: { count: number }): React.ReactNode {
  const geometry = useMemo((): BufferGeometry => {
    const rand = seeded(7);
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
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
  }, [count]);

  return (
    <points geometry={geometry}>
      <pointsMaterial color="#dfe6ff" size={1.6} sizeAttenuation={false} transparent opacity={0.8} fog={false} />
    </points>
  );
}

/** 로우폴리 언덕: 격자 평면 꼭짓점을 사인파로 올리고, 각진 면(flat shading)으로 */
function makeHill(width: number, depth: number, segX: number, segZ: number, height: number, seed: number): BufferGeometry {
  const g = new PlaneGeometry(width, depth, segX, segZ);
  g.rotateX(-Math.PI / 2);
  const rand = seeded(seed);
  const pos = g.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const wave = Math.sin(x * 0.18 + seed) * 0.6 + Math.sin(x * 0.07 + z * 0.12) * 0.8 + Math.cos(z * 0.25) * 0.3;
    pos.setY(i, (wave + rand() * 0.35) * height);
  }
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  g.dispose();
  return flat;
}

function Hills(): React.ReactNode {
  const near = useMemo(() => makeHill(40, 24, 20, 12, 0.5, 3), []);
  const far = useMemo(() => makeHill(110, 30, 28, 8, 2.2, 11), []);
  return (
    <>
      <mesh geometry={far} position={[0, -0.5, -32]}>
        <meshLambertMaterial color="#2b2f5a" flatShading />
      </mesh>
      <mesh geometry={near} position={[0, -0.6, -4]}>
        <meshLambertMaterial color="#c9cbe6" flatShading />
      </mesh>
    </>
  );
}

/** 등불 빛 번짐 — 64px 캔버스에 원형 그라데이션 한 장 (이미지 파일 없음) */
function makeGlowTexture(): CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, "rgba(255, 214, 150, 1)");
    grad.addColorStop(0.35, "rgba(255, 160, 80, 0.45)");
    grad.addColorStop(1, "rgba(255, 140, 60, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  return new CanvasTexture(canvas);
}

const LANTERN_START = new Vector3(0.7, 0.4, 2);
const LANTERN_RISE_SECONDS = 16;

/** 등불 1개 — 언덕에서 천천히 떠올라 하늘로. 테스트용이라 끝나면 다시 처음부터 */
function Lantern(): React.ReactNode {
  const group = useRef<Group>(null);
  const glow = useRef<Sprite>(null);
  const glowTexture = useMemo(() => makeGlowTexture(), []);

  useFrame(({ clock }): void => {
    const g = group.current;
    if (!g) return;
    const t = clock.elapsedTime;
    const p = (t % LANTERN_RISE_SECONDS) / LANTERN_RISE_SECONDS; // 0 → 1
    const eased = p * p * (3 - 2 * p);
    g.position.set(
      LANTERN_START.x + Math.sin(t * 0.6) * 0.25 - eased * 1.5,
      LANTERN_START.y + eased * 11,
      LANTERN_START.z - eased * 9,
    );
    g.rotation.y = t * 0.3;
    if (glow.current) {
      // 은은한 깜빡임 + 시작·끝에서 서서히 나타나고 사라짐
      const fade = Math.min(1, p * 8) * Math.min(1, (1 - p) * 6);
      glow.current.material.opacity = (0.75 + Math.sin(t * 7) * 0.08 + Math.sin(t * 3.1) * 0.06) * fade;
    }
  });

  return (
    <group ref={group}>
      <mesh>
        <cylinderGeometry args={[0.16, 0.12, 0.3, 6]} />
        <meshBasicMaterial color="#ffc07a" fog={false} />
      </mesh>
      <sprite ref={glow} scale={[1.3, 1.3, 1]}>
        <spriteMaterial map={glowTexture} blending={AdditiveBlending} transparent depthWrite={false} fog={false} />
      </sprite>
    </group>
  );
}

/** 카메라 고정 + 아주 살짝 흔들림 */
function CameraSway(): null {
  const camera = useThree((s) => s.camera);
  useFrame(({ clock }): void => {
    const t = clock.elapsedTime;
    camera.position.set(Math.sin(t * 0.15) * 0.12, 1.6 + Math.sin(t * 0.21) * 0.04, 6);
    camera.lookAt(CAMERA_TARGET);
  });
  return null;
}

function NoWebGL(): React.ReactNode {
  // WebGL이 안 되는 기기 — CSS 하늘(부모 배경)만 보이고 안내 한 줄
  return (
    <p className="absolute inset-x-0 bottom-10 px-6 text-center text-sm text-sub">
      이 기기에서는 3D 장면을 보여 줄 수 없어요.
    </p>
  );
}

function readDebugFlag(): boolean {
  return new URLSearchParams(window.location.search).has("debug");
}

export default function DawnHillScene(): React.ReactNode {
  // ssr:false 로만 불리므로 window 접근 안전. ?debug 가 있을 때만 성능 수치 표시
  const [debug] = useState<boolean>(readDebugFlag);
  const overlay = useRef<PerfOverlayHandle>(null);
  // 코어 4개 이하(저사양 추정)는 픽셀 비율 1·별 수 줄임
  const [lowEnd] = useState<boolean>(() => (navigator.hardwareConcurrency ?? 8) <= 4);

  return (
    <>
      <Canvas
        className="!absolute inset-0"
        dpr={[1, lowEnd ? 1 : MAX_DPR]}
        linear
        flat
        gl={{ antialias: !lowEnd, powerPreference: "default" }}
        camera={{ fov: 55, near: 0.1, far: 200, position: [0, 1.6, 6] }}
        fallback={<NoWebGL />}
      >
        <fog attach="fog" args={[FOG, 12, 60]} />
        <hemisphereLight args={["#5b6aa8", "#1a1d3a", 0.9]} />
        <directionalLight color="#ffb27a" intensity={0.8} position={[0, 3, -20]} />
        <Sky />
        <Stars count={lowEnd ? 120 : 260} />
        <Hills />
        <Lantern />
        <CameraSway />
        {debug && <PerfProbe target={overlay} />}
      </Canvas>
      {debug && <PerfOverlay ref={overlay} lowEnd={lowEnd} />}
    </>
  );
}
