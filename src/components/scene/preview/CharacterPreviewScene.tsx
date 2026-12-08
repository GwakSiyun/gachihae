"use client";

// 캐릭터 미리보기 — 남/여를 나란히 세워 한복 색·걷는 동작을 확인 (/preview/character, 검색 제외)
// 끌어서 돌려 보기·두 손가락(휠)으로 확대. 아래 버튼으로 색 바꾸기·걷기·먹기(오물오물) 켜고 끄기.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import Character from "../character/Character";
import { HANBOK_COLORS } from "../character/characterLook";
import PerfOverlay, { PerfProbe, type PerfOverlayHandle } from "../PerfOverlay";
import { startDpr } from "../quality";
import { PALETTE } from "../village/palette";

const TARGET: readonly [number, number, number] = [0, 0.6, 0];
const START_POSITION: [number, number, number] = [0.8, 1.2, 3.1];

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
    c.minDistance = 1.4;
    c.maxDistance = 8;
    c.maxPolarAngle = Math.PI * 0.49;
    c.update();
    controls.current = c;
    return (): void => {
      c.dispose();
      controls.current = null;
    };
  }, [camera, gl]);

  useFrame((): void => {
    controls.current?.update();
  });
  return null;
}

function readDebugFlag(): boolean {
  return new URLSearchParams(window.location.search).has("debug");
}

const buttonClass =
  "pointer-events-auto rounded-full bg-black/35 px-4 py-2.5 text-sm font-semibold text-ink ring-1 ring-white/15 backdrop-blur transition hover:bg-black/50";

export default function CharacterPreviewScene(): React.ReactNode {
  const [debug] = useState<boolean>(readDebugFlag);
  const [dpr] = useState<number>(() => startDpr(window.devicePixelRatio));
  const [colorIndex, setColorIndex] = useState<number>(0);
  const [walking, setWalking] = useState<boolean>(false);
  const [eating, setEating] = useState<boolean>(false);
  const [food, setFood] = useState<"mandu" | "tteokguk">("mandu");
  const overlay = useRef<PerfOverlayHandle>(null);
  const color = HANBOK_COLORS[colorIndex] ?? HANBOK_COLORS[0];
  const speed = walking ? 1 : 0;

  return (
    <>
      <Canvas
        className="!absolute inset-0"
        dpr={dpr}
        linear
        flat
        gl={{ antialias: true, alpha: true, powerPreference: "default" }}
        camera={{ fov: 45, near: 0.05, far: 100, position: START_POSITION }}
      >
        {/* 마을과 같은 조명 */}
        <hemisphereLight args={["#e2e4ff", "#5d5878", 2.4]} />
        <directionalLight color="#ffb27a" intensity={1.3} position={[12, 8, 10]} />
        <mesh position={[0, -0.05, 0]}>
          <cylinderGeometry args={[4, 4, 0.1, 32]} />
          <meshLambertMaterial color={PALETTE.snowShade} />
        </mesh>
        <Character gender="male" color={color} speed={speed} eating={eating} food={food} position={[-0.5, 0, 0]} />
        <Character gender="female" color={color} speed={speed} eating={eating} food={food} position={[0.5, 0, 0]} timeOffset={0.23} />
        <DragControls />
        {debug && <PerfProbe target={overlay} />}
      </Canvas>
      {debug && <PerfOverlay ref={overlay} />}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap justify-center gap-2 px-4 pb-[max(env(safe-area-inset-bottom),1.25rem)]">
        <button type="button" className={buttonClass} onClick={(): void => setColorIndex((i) => (i + 1) % HANBOK_COLORS.length)}>
          색 바꾸기 · {color.label}
        </button>
        <button type="button" className={buttonClass} onClick={(): void => setWalking((w) => !w)}>
          {walking ? "멈추기" : "걷기"}
        </button>
        <button type="button" className={buttonClass} onClick={(): void => setEating((e) => !e)}>
          {eating ? "그만 먹기" : "먹기"}
        </button>
        <button type="button" className={buttonClass} onClick={(): void => setFood((f) => (f === "mandu" ? "tteokguk" : "mandu"))}>
          {food === "mandu" ? "만두" : "떡국"}
        </button>
      </div>
    </>
  );
}
