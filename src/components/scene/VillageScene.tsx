"use client";

// 새벽 눈 마을 — v1 메인 장면 (카메라 고정, v2 부터 캐릭터를 따라가는 3인칭)
// 구성: 하늘·별·해·조명(DayCycle) + 먼 능선 실루엣 2겹 + 마을 바닥(village/VillageGround) + 소원등 광장(SkyDeck) + 보신각(BosingakPlace) + 강·다리 + 눈 소나무·길가 석등(바닥 불빛) + 하늘 소원 등불(SkyLanterns — 서버 목록 + 방금 날린 내 등불) + 강 소원등(RiverLanterns)·강가 팻말
// 장소(보신각·소원등 광장 등)는 다음 PR들에서 하나씩 올린다
// 성능 원칙: 그림자 없음 · 텍스처·이미지 파일 없음(빛 번짐도 셰이더 계산) · 조명 2개 · 픽셀 비율 최대 1.5, 느리면 1로 자동
// 에셋은 전부 코드로 만든 기본 도형 — 외부 3D 파일·라이선스 대상 없음
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  type MeshBasicMaterial,
  Vector3,
} from "three";
import { emitSceneStage } from "@/lib/sceneProgress";
import { currentSunrise, smoothstep } from "@/lib/sunrise/sunrise";
import PerfOverlay, {
  PerfProbe,
  type PerfOverlayHandle,
  type QualityStatus,
} from "./PerfOverlay";
import { MEASURE_SECONDS, WARMUP_SECONDS, nextDpr, startDpr } from "./quality";
import DayCycle from "./DayCycle";
import Snowfall from "./Snowfall";
import VillageGround from "./village/VillageGround";
import { VILLAGE_CAMERA } from "./village/camera";
import BosingakPlace from "./village/BosingakPlace";
import SkyDeck from "./village/SkyDeck";
import CharmShop from "./village/CharmShop";
import FoodStall from "./village/FoodStall";
import ArchBridge from "./village/ArchBridge";
import PathLanterns from "./village/PathLanterns";
import PlayerController from "./player/PlayerController";
import StonePath from "./village/StonePath";
import RemotePlayers from "./player/RemotePlayers";
import RiverLanterns from "./village/RiverLanterns";
import { RIVER_SIGN } from "./village/riverLanternLayout";
import Signpost from "./village/Signpost";
import SkyLanterns from "./village/SkyLanterns";
import SnowPines from "./village/SnowPines";
import type { PublicWish } from "@/lib/wishes/types";
import River from "./village/River";
import {
  BELL_DECK_PATH_HALF,
  BELL_PLACE,
  BELL_TERRACE,
  bellDeckPath,
} from "./village/places";
import { bellPathAroundBridge } from "./village/riverLayout";
import { Stairs, StoneTerrace } from "./village/Terrace";


// 마을을 비스듬히 내려다보는 고정 카메라 (콘셉트 이미지처럼 위에서 앞쪽으로)
const CAMERA_POSITION = new Vector3(...VILLAGE_CAMERA.position);

/** 고정 시드 난수 — 새로고침해도 별·능선 모양이 같게 */
function seeded(seed: number): () => number {
  let s = seed;
  return (): number => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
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
    const top =
      baseY +
      (Math.sin(i * 0.55 + seed) * 0.5 + 0.5) * amplitude +
      rand() * amplitude * 0.35;
    const k = i * rows * 3;
    positions.set([x, top, 0, x, top - SNOW_DEPTH, 0, x, -4, 0], k);
    colors.set(
      [snow.r, snow.g, snow.b, rock.r, rock.g, rock.b, rock.r, rock.g, rock.b],
      k,
    );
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

/** 돌 광장 → 보신각 돌길(다리 앞뒤 두 토막, 물 위로 지나가지 않게) + 보신각 ↔ 소원등 광장 돌길 — 색은 모든 길 같은 PALETTE.path */
function BellPath(): React.ReactNode {
  const segments = useMemo(() => bellPathAroundBridge(), []);
  const toDeck = useMemo(() => bellDeckPath(), []);
  return (
    <>
      {segments.map((seg, i) => (
        <StonePath key={seg.center[1]} center={seg.center} rotationY={seg.rotationY} width={2.2} length={seg.length} seed={41 + i} />
      ))}
      {/* 다른 길과 같은 높이 (높이 차가 있으면 겹친 곳에 각진 턱이 보임) — 겹친 곳은 "항상 뒤에 그리기"로 깜빡임 방지,
          색이 같아 한 길로 이어져 보임 */}
      <StonePath center={toDeck.center} rotationY={toDeck.rotationY} width={BELL_DECK_PATH_HALF * 2} length={toDeck.length} seed={53} />
    </>
  );
}

/** 먼 능선 실루엣 2겹 — 마을 뒤(북쪽) 멀리 */
function Ridges(): React.ReactNode {
  // 바닥(눈 언덕)이 끝나는 곳(z ≈ -63)보다 뒤에, 언덕 위로 솟게 높이를 잡음 — 예전엔 언덕에 묻혀 검은 조각만 보였다
  // 라벤더빛 바위 + 눈 덮인 봉우리 (예전엔 거의 검은 실루엣이라 가까운 벽처럼 보였다)
  const ridgeFar = useMemo(
    () => makeRidge(220, 34, 8, 10, 11, "#e6e1fa", "#8478ae"),
    [],
  );
  const ridgeMid = useMemo(
    () => makeRidge(190, 30, 5, 7, 19, "#dbd5f3", "#665c96"),
    [],
  );
  // 낮엔 먼 산이 밤 색(어두운 라벤더)대로면 하늘과 안 맞아서, 해가 뜨는 만큼 푸르고 밝게 곱한다 (조명 없는 단색이라 색으로만)
  const farMaterial = useRef<MeshBasicMaterial>(null);
  const midMaterial = useRef<MeshBasicMaterial>(null);
  const tint = useMemo(() => new Color(), []);
  useFrame((): void => {
    const day = smoothstep(0.3, 1, currentSunrise(Date.now()));
    tint.setRGB(1 + 0.3 * day, 1 + 0.5 * day, 1 + 0.65 * day);
    farMaterial.current?.color.copy(tint);
    midMaterial.current?.color.copy(tint);
  });
  return (
    <>
      <mesh geometry={ridgeFar} position={[0, 0, -92]}>
        <meshBasicMaterial ref={farMaterial} vertexColors />
      </mesh>
      <mesh geometry={ridgeMid} position={[0, 0, -74]}>
        <meshBasicMaterial ref={midMaterial} vertexColors />
      </mesh>
    </>
  );
}

function AdaptiveDpr({
  statusRef,
}: {
  statusRef: RefObject<QualityStatus>;
}): null {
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

/** 첫 화면이 실제로 몇 번 그려지면 로딩 화면에 "준비 끝" 알림 */
function FirstFrames(): null {
  const frames = useRef<number>(0);
  useFrame((): void => {
    frames.current += 1;
    if (frames.current === 3) emitSceneStage("ready");
  });
  return null;
}

function NoWebGL(): React.ReactNode {
  // WebGL이 안 되는 기기 — CSS 하늘(부모 배경)만 보이고 안내 한 줄 (로딩 화면은 닫아 안내가 보이게)
  useEffect((): void => emitSceneStage("ready"), []);
  return (
    <p className="absolute inset-x-0 bottom-10 px-6 text-center text-sm text-sub">
      이 기기에서는 3D 장면을 보여 줄 수 없어요.
    </p>
  );
}

function readDebugFlag(): boolean {
  return new URLSearchParams(window.location.search).has("debug");
}

export default function VillageScene({
  wishes,
  riverWishes,
}: {
  wishes: PublicWish[];
  riverWishes: PublicWish[];
}): React.ReactNode {
  // ssr:false 로만 불리므로 window 접근 안전. ?debug 가 있을 때만 성능 수치 표시
  const [debug] = useState<boolean>(readDebugFlag);
  const [initialDpr] = useState<number>(() =>
    startDpr(window.devicePixelRatio),
  );
  const overlay = useRef<PerfOverlayHandle>(null);
  const quality = useRef<QualityStatus>({ averageFps: null, lowered: false });
  // 로딩 화면 진행: 장면 코드가 붙음
  useEffect((): void => emitSceneStage("mounted"), []);

  return (
    <>
      <Canvas
        className="!absolute inset-0 touch-none"
        dpr={initialDpr}
        linear
        flat
        gl={{ antialias: true, powerPreference: "default" }}
        camera={{
          fov: 55,
          near: 0.1,
          far: 220,
          position: [CAMERA_POSITION.x, CAMERA_POSITION.y, CAMERA_POSITION.z],
        }}
        fallback={<NoWebGL />}
        onCreated={(): void => emitSceneStage("drawing")}
      >
        <FirstFrames />
        {/* 하늘·안개·조명·별·해 — 평소 새벽, 새해에 해가 뜸 */}
        <DayCycle />
        {/* 눈 내리는 효과 — 화면 전체, 계산은 GPU */}
        <Snowfall />
        <Ridges />
        <VillageGround />
        <SkyDeck />
        <CharmShop />
        <FoodStall />
        <SnowPines />
        <PathLanterns />
        <River />
        {/* 강가 "소원등 띄우기" 팻말 (아치 다리 왼쪽, 광장 쪽 강가) */}
        <Signpost
          title="소원등 띄우기"
          sub="강에 소원을 띄워 보세요"
          position={[RIVER_SIGN.position[0], 0, RIVER_SIGN.position[1]]}
          rotationY={RIVER_SIGN.rotationY}
        />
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
            <Stairs
              height={BELL_TERRACE.height}
              width={BELL_TERRACE.stairsWidth}
            />
          </group>
        </group>
        <BosingakPlace
          center={BELL_PLACE.center}
          signRotationY={0.12}
          elevation={BELL_TERRACE.height}
        />
        <SkyLanterns wishes={wishes} />
        <RiverLanterns wishes={riverWishes} />
        {/* 내 캐릭터 + 3인칭 카메라 (예전 고정 카메라 CameraRig 대신) */}
        <PlayerController />
        <RemotePlayers />
        <AdaptiveDpr statusRef={quality} />
        {debug && <PerfProbe target={overlay} quality={quality} />}
      </Canvas>
      {debug && <PerfOverlay ref={overlay} />}
    </>
  );
}
