"use client";

// 보신각 비교용 미리보기 — 콘셉트 이미지와 비슷한 높이·각도에서 시작해, 손(드래그)으로 직접 돌려 본다.
// (예전엔 카메라가 혼자 천천히 돌아서 보고 싶은 각도까지 기다려야 했다)
// 마을 전체가 아니라 보신각 모델과 팻말만 확인하는 용도 (/preview/bell, 검색 제외)
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import PerfOverlay, { PerfProbe, type PerfOverlayHandle, type QualityStatus } from "../PerfOverlay";
import { startDpr } from "../quality";
import BellPavilion from "../village/BellPavilion";
import Signpost from "../village/Signpost";

const TARGET: readonly [number, number, number] = [0, 2.8, 0];
const RADIUS = 16;
const HEIGHT = 8;
/** 정면(+z)에서 오른쪽으로 살짝 돌린 각도 — 이미지처럼 비스듬히 시작 */
const START_ANGLE = 0.45;
const START_POSITION: [number, number, number] = [Math.sin(START_ANGLE) * RADIUS, HEIGHT, Math.cos(START_ANGLE) * RADIUS];

/**
 * 드래그로 돌려 보기 — three.js 기본 포함 OrbitControls (새 라이브러리 없음)
 * 폰: 한 손가락 끌기 = 회전, 두 손가락 = 확대·축소 / PC: 마우스 끌기 = 회전, 휠 = 확대·축소
 * 옆으로 밀기(pan)는 끄고, 너무 가깝거나 멀거나 바닥 아래로 가지 않게 제한
 */
function DragControls(): null {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const controls = useRef<OrbitControls | null>(null);

  useEffect((): (() => void) => {
    const c = new OrbitControls(camera, gl.domElement);
    c.target.set(TARGET[0], TARGET[1], TARGET[2]);
    c.enableDamping = true;
    c.dampingFactor = 0.08;
    c.enablePan = false;
    c.minDistance = 7;
    c.maxDistance = 30;
    c.maxPolarAngle = Math.PI * 0.47; // 거의 수평까지만 (바닥 아래 X)
    c.update();
    controls.current = c;
    return (): void => {
      c.dispose();
      controls.current = null;
    };
  }, [camera, gl]);

  // 손을 뗀 뒤 부드럽게 멈추는 효과(damping)는 매 프레임 update 가 필요
  useFrame((): void => {
    controls.current?.update();
  });
  return null;
}

function readDebugFlag(): boolean {
  return new URLSearchParams(window.location.search).has("debug");
}

export default function BellPreviewScene(): React.ReactNode {
  const [debug] = useState<boolean>(readDebugFlag);
  const [dpr] = useState<number>(() => startDpr(window.devicePixelRatio));
  const overlay = useRef<PerfOverlayHandle>(null);
  const quality = useRef<QualityStatus>({ averageFps: null, lowered: false });

  return (
    <>
      <Canvas
        className="!absolute inset-0"
        dpr={dpr}
        linear
        flat
        gl={{ antialias: true, alpha: true, powerPreference: "default" }}
        camera={{ fov: 50, near: 0.1, far: 200, position: START_POSITION }}
      >
        <fog attach="fog" args={["#5a4a86", 24, 70]} />
        {/* 라벤더 하늘빛 + 해 뜨는 쪽(앞 오른쪽)에서 오는 주황빛 — 그림자 없이 방향만 */}
        <hemisphereLight args={["#c3b9f0", "#4a3f6e", 2.6]} />
        <directionalLight color="#ffb27a" intensity={1.3} position={[12, 8, 10]} />
        {/* 눈 바닥 */}
        <mesh position={[0, -0.05, 0]}>
          <cylinderGeometry args={[26, 26, 0.1, 24]} />
          <meshLambertMaterial color="#e6e0f7" />
        </mesh>
        <BellPavilion />
        {/* 계단 앞 왼쪽 석등(x -2.4) 바로 옆 팻말 — 기둥은 판 가운데, 판 오른쪽 끝이 석등과 약 0.4m 떨어져 가리지 않음.
            아직 열리지 않은 곳이라 "곧 열려요" (없는 기능을 있는 척하지 않음) */}
        <Signpost title="보신각 종" sub="곧 열려요" position={[-3.7, 0, 6.3]} rotationY={0.3} />
        <DragControls />
        {debug && <PerfProbe target={overlay} quality={quality} />}
      </Canvas>
      {debug && <PerfOverlay ref={overlay} />}
    </>
  );
}
