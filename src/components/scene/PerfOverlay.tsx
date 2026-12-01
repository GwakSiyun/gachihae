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
}

export default function PerfOverlay({ ref }: PerfOverlayProps): React.ReactNode {
  const textRef = useRef<HTMLPreElement>(null);
  useImperativeHandle(ref, (): PerfOverlayHandle => ({
    update: (text: string): void => {
      if (textRef.current) textRef.current.textContent = text;
    },
  }));

  return (
    <div className="pointer-events-none absolute bottom-[max(env(safe-area-inset-bottom),0.75rem)] left-3 rounded-md bg-black/60 px-2 py-1 font-mono text-[11px] leading-snug text-white">
      <pre ref={textRef}>측정 중…</pre>
    </div>
  );
}

/** 화질 자동 조정 결과 — AdaptiveDpr 가 쓰고 PerfProbe 가 읽는다 */
export interface QualityStatus {
  averageFps: number | null; // null = 아직 측정 중
  lowered: boolean;
}

interface PerfProbeProps {
  target: RefObject<PerfOverlayHandle | null>;
  /** 화질 자동 조정(AdaptiveDpr)을 실제로 돌리는 화면만 넘긴다. 없으면 "자동 화질" 줄을 아예 안 보여 줌
   *  (예전엔 측정하지 않는 미리보기에도 "측정 중"이 영원히 떠 있었다) */
  quality?: RefObject<QualityStatus>;
}

const SAMPLE_SECONDS = 0.5;

/** Canvas 안에서 프레임을 세서 PerfOverlay 로 넘김 */
export function PerfProbe({ target, quality }: PerfProbeProps): null {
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
    const q = quality?.current;
    const qualityText = !q
      ? null
      : q.averageFps === null
        ? "자동 화질: 측정 중"
        : `자동 화질: 평균 ${q.averageFps.toFixed(0)} → ${q.lowered ? "해상도 낮춤" : "유지"}`;
    target.current?.update(
      [
        `FPS ${fps.toFixed(0)} (최저 ${minText})`,
        `DPR ${gl.getPixelRatio().toFixed(2)} / 기기 ${window.devicePixelRatio}`,
        `삼각형 ${info.triangles} · draw ${info.calls}`,
        `화면 ${window.innerWidth}×${window.innerHeight}`,
        qualityText,
        `코어(기기 보고값) ${navigator.hardwareConcurrency ?? "-"}`,
      ]
        .filter((line): line is string => line !== null)
        .join("\n"),
    );
    frames.current = 0;
    elapsed.current = 0;
  });

  return null;
}
