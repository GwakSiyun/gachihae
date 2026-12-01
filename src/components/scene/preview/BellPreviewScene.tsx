"use client";

// 보신각 비교용 미리보기 — 콘셉트 이미지와 비슷한 높이·각도에서 천천히 좌우로 돌며 보여 준다.
// 마을 전체가 아니라 보신각 모델 하나만 확인하는 용도 (/preview/bell, 검색 제외)
import { Canvas, useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import { Vector3 } from "three";
import PerfOverlay, { PerfProbe, type PerfOverlayHandle, type QualityStatus } from "../PerfOverlay";
import { startDpr } from "../quality";
import BellPavilion from "../village/BellPavilion";

const TARGET = new Vector3(0, 2.8, 0);
const RADIUS = 16;
const HEIGHT = 8;
/** 정면(+z)에서 오른쪽으로 살짝 돌린 각도 — 이미지처럼 비스듬히 */
const BASE_ANGLE = 0.45;

function OrbitSway(): null {
  useFrame(({ clock, camera }): void => {
    const a = BASE_ANGLE + Math.sin(clock.elapsedTime * 0.12) * 0.55;
    camera.position.set(Math.sin(a) * RADIUS, HEIGHT, Math.cos(a) * RADIUS);
    camera.lookAt(TARGET);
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
        camera={{ fov: 50, near: 0.1, far: 200, position: [7, HEIGHT, 14] }}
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
        <OrbitSway />
        {debug && <PerfProbe target={overlay} quality={quality} />}
      </Canvas>
      {debug && <PerfOverlay ref={overlay} />}
    </>
  );
}
