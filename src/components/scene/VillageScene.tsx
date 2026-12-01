"use client";

// 새벽 눈 마을 — v1 메인 장면 (카메라 고정, v2 부터 캐릭터를 따라가는 3인칭)
// 구성: 하늘 그라데이션(셰이더 구) + 별 + 먼 능선 실루엣 2겹 + 마을 바닥(village/VillageGround) + 소원등 광장(SkyDeck) + 보신각(BosingakPlace) + 강·다리 + 눈 소나무·길가 석등(바닥 불빛) + 떠오르는 장식 등불 1개
// 장소(보신각·소원등 광장 등)는 다음 PR들에서 하나씩 올린다
// 성능 원칙: 그림자 없음 · 텍스처·이미지 파일 없음(빛 번짐도 셰이더 계산) · 조명 2개 · 픽셀 비율 최대 1.5, 느리면 1로 자동
// 에셋은 전부 코드로 만든 기본 도형 — 외부 3D 파일·라이선스 대상 없음
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, useState, type RefObject } from "react";
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  Vector3,
  type Group,
  type Mesh,
  type ShaderMaterial,
} from "three";
import PerfOverlay, { PerfProbe, type PerfOverlayHandle, type QualityStatus } from "./PerfOverlay";
import { MEASURE_SECONDS, WARMUP_SECONDS, nextDpr, startDpr } from "./quality";
import VillageGround from "./village/VillageGround";
import { cameraFovFor } from "./village/camera";
import BosingakPlace from "./village/BosingakPlace";
import SkyDeck from "./village/SkyDeck";
import ArchBridge from "./village/ArchBridge";
import PathLanterns from "./village/PathLanterns";
import SnowPines from "./village/SnowPines";
import River from "./village/River";
import { BELL_PLACE, BELL_TERRACE, SKY_DECK } from "./village/places";
import { bellPathAroundBridge } from "./village/riverLayout";
import { Stairs, StoneTerrace } from "./village/Terrace";

const SKY_TOP = new Color("#0b1530");
const SKY_MID = new Color("#26306a");
const SKY_HORIZON = new Color("#8a4f6a");
const SKY_GLOW = new Color("#f29350");
const FOG = "#5b5488"; // 예전 #3a3560 은 너무 어두워 먼 산·건물이 검게 물들었다

// 마을을 비스듬히 내려다보는 고정 카메라 (콘셉트 이미지처럼 위에서 앞쪽으로)
const CAMERA_POSITION = new Vector3(0, 8.5, 13);
const CAMERA_TARGET = new Vector3(0, 1, -7);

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

/** 고정 시드 난수 — 새로고침해도 별·능선 모양이 같게 */
function seeded(seed: number): () => number {
  let s = seed;
  return (): number => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const STAR_COUNT = 260;

function Stars(): React.ReactNode {
  const geometry = useMemo((): BufferGeometry => {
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
  }, []);

  return (
    <points geometry={geometry}>
      <pointsMaterial color="#dfe6ff" size={1.6} sizeAttenuation={false} transparent opacity={0.8} fog={false} />
    </points>
  );
}

/**
 * 먼 능선: 카메라를 마주 보는 세로 띠 하나(윗변만 들쭉날쭉).
 * 예전 '먼 언덕 평면'은 뒤쪽 가장자리가 들려 보여 띠가 꼬인 것처럼 보였다 → 실루엣으로 교체.
 * 조명 없는 단색(MeshBasic) + 안개로 멀수록 흐리게 — 계산도 가장 싸다.
 */
/**
 * 먼 산줄기: 카메라를 마주 보는 세로 띠 (윗변만 들쭉날쭉). 위아래 3줄 — 꼭대기(눈) · 그 아래(바위) · 바닥.
 * 꼭대기에서 바위로 색이 번져 "눈 덮인 봉우리"처럼 보인다. 조명 없는 단색(MeshBasic + 꼭짓점 색) — 가장 가벼움.
 */
function makeRidge(
  width: number,
  segments: number,
  baseY: number,
  amplitude: number,
  seed: number,
  snowColor: string,
  rockColor: string,
): BufferGeometry {
  const rand = seeded(seed);
  const SNOW_DEPTH = 2.2;
  const rows = 3;
  const positions = new Float32Array((segments + 1) * rows * 3);
  const colors = new Float32Array((segments + 1) * rows * 3);
  const snow = new Color(snowColor);
  const rock = new Color(rockColor);
  for (let i = 0; i <= segments; i++) {
    const x = -width / 2 + (width * i) / segments;
    const top = baseY + (Math.sin(i * 0.55 + seed) * 0.5 + 0.5) * amplitude + rand() * amplitude * 0.35;
    const k = i * rows * 3;
    positions.set([x, top, 0, x, top - SNOW_DEPTH, 0, x, -4, 0], k);
    colors.set([snow.r, snow.g, snow.b, rock.r, rock.g, rock.b, rock.r, rock.g, rock.b], k);
  }
  const index: number[] = [];
  for (let i = 0; i < segments; i++) {
    for (let r = 0; r < rows - 1; r++) {
      const a = i * rows + r; // 이 열의 위
      const b = a + 1; // 이 열의 아래
      const c = a + rows; // 다음 열의 위
      const d = c + 1; // 다음 열의 아래
      index.push(a, b, c, c, b, d);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(positions, 3));
  g.setAttribute("color", new BufferAttribute(colors, 3));
  g.setIndex(index);
  return g;
}

/** 돌 광장 → 보신각 돌길 — 다리 앞뒤 두 토막 (물 위로 돌길이 지나가지 않게) */
function BellPath(): React.ReactNode {
  const segments = useMemo(() => bellPathAroundBridge(), []);
  return (
    <>
      {segments.map((seg) => (
        <mesh key={seg.center[1]} position={[seg.center[0], 0.05, seg.center[1]]} rotation={[0, seg.rotationY, 0]}>
          <boxGeometry args={[2.2, 0.06, seg.length]} />
          <meshLambertMaterial color="#8a83ab" />
        </mesh>
      ))}
    </>
  );
}

/** 먼 능선 실루엣 2겹 — 마을 뒤(북쪽) 멀리 */
function Ridges(): React.ReactNode {
  // 바닥(눈 언덕)이 끝나는 곳(z ≈ -63)보다 뒤에, 언덕 위로 솟게 높이를 잡음 — 예전엔 언덕에 묻혀 검은 조각만 보였다
  // 라벤더빛 바위 + 눈 덮인 봉우리 (예전엔 거의 검은 실루엣이라 가까운 벽처럼 보였다)
  const ridgeFar = useMemo(() => makeRidge(220, 34, 8, 10, 11, "#e6e1fa", "#8478ae"), []);
  const ridgeMid = useMemo(() => makeRidge(190, 30, 5, 7, 19, "#dbd5f3", "#665c96"), []);
  return (
    <>
      <mesh geometry={ridgeFar} position={[0, 0, -92]}>
        <meshBasicMaterial vertexColors />
      </mesh>
      <mesh geometry={ridgeMid} position={[0, 0, -74]}>
        <meshBasicMaterial vertexColors />
      </mesh>
    </>
  );
}

// 등불 몸통: 위가 조금 넓은 종이 등불. 아래(불꽃 쪽)는 밝은 노랑, 위로 갈수록 주황
const lanternVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const lanternFragment = /* glsl */ `
  uniform float uFlicker;
  varying vec2 vUv;
  void main() {
    vec3 bottom = vec3(1.0, 0.86, 0.55);
    vec3 top = vec3(0.93, 0.42, 0.16);
    vec3 color = mix(bottom, top, smoothstep(0.0, 1.0, vUv.y)) * (0.92 + uFlicker * 0.08);
    gl_FragColor = vec4(color, 1.0);
  }
`;

// 빛 번짐: 카메라를 항상 마주 보는 사각형에 원형 감쇠를 셰이더로 계산 (이미지 텍스처 없음 → 폰에서 깨질 일 없음)
const glowFragment = /* glsl */ `
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float a = clamp(1.0 - d, 0.0, 1.0);
    a = a * a;
    gl_FragColor = vec4(vec3(1.0, 0.62, 0.3) * a * uOpacity, 1.0);
  }
`;

/** 장식 등불은 소원등 날리기 광장 가운데에서 출발 (누군가의 소원이 아님 — 실제 소원 등불은 소원 화면 PR에서) */
const LANTERN_START = new Vector3(SKY_DECK.center[0], SKY_DECK.height + 0.4, SKY_DECK.center[1]);
const LANTERN_RISE_SECONDS = 16;

/** 등불 1개 — 언덕에서 천천히 떠올라 하늘로. 테스트용이라 끝나면 다시 처음부터 */
function Lantern(): React.ReactNode {
  const group = useRef<Group>(null);
  const body = useRef<Mesh>(null);
  const glow = useRef<Mesh>(null);
  const camera = useThree((s) => s.camera);
  const bodyUniforms = useMemo(() => ({ uFlicker: { value: 0 } }), []);
  const glowUniforms = useMemo(() => ({ uOpacity: { value: 0 } }), []);

  useFrame(({ clock }): void => {
    const g = group.current;
    if (!g) return;
    const t = clock.elapsedTime;
    const p = (t % LANTERN_RISE_SECONDS) / LANTERN_RISE_SECONDS; // 0 → 1
    const eased = p * p * (3 - 2 * p);
    g.position.set(
      LANTERN_START.x + Math.sin(t * 0.6) * 0.2 - eased * 2,
      LANTERN_START.y + eased * 12,
      LANTERN_START.z - eased * 14,
    );
    const flicker = Math.sin(t * 7) * 0.5 + Math.sin(t * 3.1) * 0.5;
    if (body.current) {
      body.current.rotation.y = t * 0.3;
      (body.current.material as ShaderMaterial).uniforms.uFlicker.value = flicker;
    }
    if (glow.current) {
      glow.current.quaternion.copy(camera.quaternion);
      // 시작·끝에서 서서히 나타나고 사라짐
      const fade = Math.min(1, p * 8) * Math.min(1, (1 - p) * 6);
      (glow.current.material as ShaderMaterial).uniforms.uOpacity.value = (0.8 + flicker * 0.08) * fade;
    }
  });

  return (
    <group ref={group}>
      <mesh ref={body}>
        <cylinderGeometry args={[0.11, 0.08, 0.2, 8]} />
        <shaderMaterial vertexShader={lanternVertex} fragmentShader={lanternFragment} uniforms={bodyUniforms} />
      </mesh>
      <mesh ref={glow} scale={0.9}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial
          vertexShader={lanternVertex}
          fragmentShader={glowFragment}
          uniforms={glowUniforms}
          blending={AdditiveBlending}
          transparent
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/** 고정 카메라 + 아주 살짝 흔들림. 세로 폰에서도 마을 양옆이 잘리지 않게 화각을 화면 비율에 맞춘다 */
function CameraRig(): null {
  // 카메라는 useFrame 이 넘겨 주는 상태에서 꺼내 쓴다 (매 프레임 직접 움직이는 three.js 객체)
  useFrame(({ clock, camera, size }): void => {
    const t = clock.elapsedTime;
    if (camera.type === "PerspectiveCamera" && "fov" in camera) {
      const fov = cameraFovFor(size.width / Math.max(1, size.height));
      if (Math.abs(camera.fov - fov) > 0.01) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }
    camera.position.set(
      CAMERA_POSITION.x + Math.sin(t * 0.15) * 0.15,
      CAMERA_POSITION.y + Math.sin(t * 0.21) * 0.05,
      CAMERA_POSITION.z,
    );
    camera.lookAt(CAMERA_TARGET);
  });
  return null;
}

/** 첫 2초 뒤 4초 동안 평균 FPS를 재서, 느리면 한 번만 해상도를 낮춘다 (quality.ts 규칙) */
function AdaptiveDpr({ statusRef }: { statusRef: RefObject<QualityStatus> }): null {
  const gl = useThree((s) => s.gl);
  const setDpr = useThree((s) => s.setDpr);
  const elapsed = useRef<number>(0);
  const measured = useRef<number>(0);
  const frames = useRef<number>(0);
  const done = useRef<boolean>(false);

  useFrame((_, delta): void => {
    if (done.current) return;
    elapsed.current += delta;
    if (elapsed.current < WARMUP_SECONDS) return;
    frames.current += 1;
    measured.current += delta;
    if (measured.current < MEASURE_SECONDS) return;
    done.current = true;
    const average = frames.current / measured.current;
    const current = gl.getPixelRatio();
    const next = nextDpr(average, current);
    statusRef.current = { averageFps: average, lowered: next !== current };
    if (next !== current) setDpr(next);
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

export default function VillageScene(): React.ReactNode {
  // ssr:false 로만 불리므로 window 접근 안전. ?debug 가 있을 때만 성능 수치 표시
  const [debug] = useState<boolean>(readDebugFlag);
  const [initialDpr] = useState<number>(() => startDpr(window.devicePixelRatio));
  const overlay = useRef<PerfOverlayHandle>(null);
  const quality = useRef<QualityStatus>({ averageFps: null, lowered: false });

  return (
    <>
      <Canvas
        className="!absolute inset-0"
        dpr={initialDpr}
        linear
        flat
        gl={{ antialias: true, powerPreference: "default" }}
        camera={{ fov: 55, near: 0.1, far: 220, position: [CAMERA_POSITION.x, CAMERA_POSITION.y, CAMERA_POSITION.z] }}
        fallback={<NoWebGL />}
      >
        <fog attach="fog" args={[FOG, 30, 110]} />
        {/* three.js 조명은 물리 단위라 세기가 약 1/π로 들어감 → 예전 0.9는 언덕이 거의 검게 나왔다 */}
        {/* 거의 흰 하늘빛 + 앞 오른쪽에서 오는 주황 새벽빛 — 눈은 희게, 돌은 회색으로 (예전 라벤더빛 조명은 모든 걸 보라로 물들였다) */}
        <hemisphereLight args={["#e2e4ff", "#5d5878", 2.4]} />
        <directionalLight color="#ffb27a" intensity={1.3} position={[12, 8, 10]} />
        <Sky />
        <Stars />
        <Ridges />
        <VillageGround />
        <SkyDeck />
        <SnowPines />
        <PathLanterns />
        <River />
        <ArchBridge />
        <BellPath />
        {/* 보신각: 높은 돌 축대 + 앞 계단, 축대 위에 보신각·석등·팻말 (팻말은 카메라를 보게 아주 살짝 오른쪽으로) */}
        <group position={[BELL_PLACE.center[0], 0, BELL_PLACE.center[1]]}>
          <StoneTerrace
            halfWidth={BELL_TERRACE.halfWidth}
            back={BELL_TERRACE.back}
            front={BELL_TERRACE.front}
            height={BELL_TERRACE.height}
          />
          <group position={[0, 0, BELL_TERRACE.front]}>
            <Stairs height={BELL_TERRACE.height} width={BELL_TERRACE.stairsWidth} />
          </group>
        </group>
        <BosingakPlace center={BELL_PLACE.center} signRotationY={0.12} elevation={BELL_TERRACE.height} />
        <Lantern />
        <CameraRig />
        <AdaptiveDpr statusRef={quality} />
        {debug && <PerfProbe target={overlay} quality={quality} />}
      </Canvas>
      {debug && <PerfOverlay ref={overlay} />}
    </>
  );
}
