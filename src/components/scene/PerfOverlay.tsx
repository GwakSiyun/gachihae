"use client";

// 폰 성능 확인용 수치 표시 — 주소에 ?debug 를 붙였을 때만 보임 (일반 방문자에겐 안 보임)
// 값은 전부 실제 측정값: FPS = 0.5초 동안 그린 프레임 수 / 경과 시간, 삼각형·draw call = three.js renderer.info
// 매 프레임 React 상태를 바꾸지 않도록 DOM 글자만 직접 갈아 끼운다.
import { useFrame, useThree } from "@react-three/fiber";
import { useImperativeHandle, useRef, type Ref, type RefObject } from "react";

export interface PerfOverlayHandle {
  update: (text: string) => void;
}

interface PerfOverlayProps {
  ref: Ref<PerfOverlayHandle>;
  lowEnd: boolean;
}

export default function PerfOverlay({ ref, lowEnd }: PerfOverlayProps): React.ReactNode {
  const textRef = useRef<HTMLPreElement>(null);
  useImperativeHandle(ref, (): PerfOverlayHandle => ({
    update: (text: string): void => {
      if (textRef.current) textRef.current.textContent = text;
    },
  }));

  return (
    <div className="pointer-events-none absolute bottom-[max(env(safe-area-inset-bottom),0.75rem)] left-3 rounded-md bg-black/60 px-2 py-1 font-mono text-[11px] leading-snug text-white">
      <pre ref={textRef}>측정 중…</pre>
      <p className="opacity-70">저사양 모드: {lowEnd ? "켜짐" : "꺼짐"}</p>
    </div>
  );
}

interface PerfProbeProps {
  target: RefObject<PerfOverlayHandle | null>;
}

const SAMPLE_SECONDS = 0.5;

/** Canvas 안에서 프레임을 세서 PerfOverlay 로 넘김 */
export function PerfProbe({ target }: PerfProbeProps): null {
  const gl = useThree((s) => s.gl);
  const frames = useRef<number>(0);
  const elapsed = useRef<number>(0);
  const minFps = useRef<number>(Infinity);

  useFrame((_, delta): void => {
    frames.current += 1;
    elapsed.current += delta;
    if (elapsed.current < SAMPLE_SECONDS) return;
    const fps = frames.current / elapsed.current;
    // 처음 몇 초(로딩 중 끊김)는 최저값에서 제외하려고 3초 지난 뒤부터 기록
    if (performance.now() > 3000) minFps.current = Math.min(minFps.current, fps);
    const info = gl.info.render;
    const minText = Number.isFinite(minFps.current) ? minFps.current.toFixed(0) : "-";
    target.current?.update(
      [
        `FPS ${fps.toFixed(0)} (최저 ${minText})`,
        `DPR ${gl.getPixelRatio().toFixed(2)} / 기기 ${window.devicePixelRatio}`,
        `삼각형 ${info.triangles} · draw ${info.calls}`,
        `화면 ${window.innerWidth}×${window.innerHeight}`,
      ].join("\n"),
    );
    frames.current = 0;
    elapsed.current = 0;
  });

  return null;
}
