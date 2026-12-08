"use client";

// 만두 1단계 그림 — 울퉁불퉁 반죽 덩어리를 밀대가 위에서 아래로 쓱 지나가며 매끈한 동그란 만두피로 만든다.
// 밀대가 지나간 윗부분은 "편 피", 아래는 아직 "덩어리"로 보이게 두 모양을 밀대 위치로 잘라(clip) 겹친다.
// 밀대 위치는 매 프레임 바뀌므로 ref 로 SVG 속성을 직접 고친다.
import { useEffect, useRef } from "react";
import { doughPath } from "@/lib/dumpling/doughShape";

export type DoughPhase = "ready" | "rolling" | "miss" | "done";

interface DoughStageProps {
  phase: DoughPhase;
  /** 밀기가 끝났을 때 */
  onRollEnd: () => void;
}

const VIEW = 150; // 그림 절반 크기 (viewBox -150~150)
const PIN_START = -128;
const PIN_END = 128;
const ROLL_MS = 900;
const LUMP = doughPath(0);
const FLAT = doughPath(1);

export default function DoughStage({ phase, onRollEnd }: DoughStageProps): React.ReactNode {
  const flatClipRef = useRef<SVGRectElement>(null);
  const lumpClipRef = useRef<SVGRectElement>(null);
  const pinRef = useRef<SVGGElement>(null);
  const doughRef = useRef<SVGGElement>(null);
  const onRollEndRef = useRef(onRollEnd);

  useEffect((): void => {
    onRollEndRef.current = onRollEnd;
  }, [onRollEnd]);

  // 밀대 위치 y 에 맞춰 편 피(위)·덩어리(아래) 잘라 보이기
  const setPin = (y: number, visible: boolean): void => {
    flatClipRef.current?.setAttribute("height", String(Math.max(0, y + VIEW)));
    lumpClipRef.current?.setAttribute("y", String(y));
    lumpClipRef.current?.setAttribute("height", String(Math.max(0, VIEW - y)));
    pinRef.current?.setAttribute("transform", `translate(0 ${y})`);
    pinRef.current?.setAttribute("opacity", visible ? "1" : "0");
  };

  useEffect((): (() => void) | void => {
    if (phase === "ready") setPin(-VIEW, false);
    if (phase === "done") setPin(VIEW, false);
    if (phase === "miss") {
      // 밀대가 비틀거리며 덜컹 — 반죽이 흔들림
      const anim = doughRef.current?.animate(
        [{ transform: "translateX(0)" }, { transform: "translateX(-9px)" }, { transform: "translateX(9px)" }, { transform: "translateX(-5px)" }, { transform: "translateX(0)" }],
        { duration: 380 },
      );
      return (): void => anim?.cancel();
    }
    if (phase !== "rolling") return;
    const t0 = performance.now();
    let frame = 0;
    const tick = (now: number): void => {
      const t = Math.min(1, (now - t0) / ROLL_MS);
      const eased = t * t * (3 - 2 * t); // 처음·끝은 천천히
      setPin(PIN_START + (PIN_END - PIN_START) * eased, true);
      if (t < 1) frame = requestAnimationFrame(tick);
      else onRollEndRef.current();
    };
    frame = requestAnimationFrame(tick);
    return (): void => cancelAnimationFrame(frame);
  }, [phase]);

  return (
    <svg viewBox={`${-VIEW} ${-VIEW} ${VIEW * 2} ${VIEW * 2}`} className="mx-auto w-full max-w-[18rem]" role="img" aria-label="만두 반죽을 밀대로 미는 그림">
      <defs>
        <radialGradient id="dough-fill" cx="42%" cy="38%" r="70%">
          <stop offset="0%" stopColor="#fffaf0" />
          <stop offset="100%" stopColor="#f2e3bf" />
        </radialGradient>
        <clipPath id="dough-flat-clip">
          <rect ref={flatClipRef} x={-VIEW} y={-VIEW} width={VIEW * 2} height={0} />
        </clipPath>
        <clipPath id="dough-lump-clip">
          <rect ref={lumpClipRef} x={-VIEW} y={-VIEW} width={VIEW * 2} height={VIEW * 2} />
        </clipPath>
      </defs>

      {/* 도마 */}
      <circle cx="0" cy="6" r="146" fill="#9a6b43" opacity="0.5" />
      <circle cx="0" cy="0" r="142" fill="#b88655" />
      <circle cx="0" cy="0" r="142" fill="none" stroke="#8a5d38" strokeWidth="3" />

      <g ref={doughRef}>
        {/* 덩어리 (아직 안 민 아래쪽) */}
        <g clipPath="url(#dough-lump-clip)">
          <path d={LUMP} fill="url(#dough-fill)" stroke="#dcc79a" strokeWidth="3" />
          <path d="M -24 -14 Q -6 -26 14 -16 M -14 12 Q 6 22 22 10" stroke="#e5d3a9" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
        {/* 매끈한 만두피 (민 위쪽) */}
        <g clipPath="url(#dough-flat-clip)">
          <path d={FLAT} fill="url(#dough-fill)" stroke="#e3d1a6" strokeWidth="3" />
          <path d={FLAT} fill="none" stroke="#fffdf6" strokeWidth="5" opacity="0.7" transform="scale(0.93)" />
        </g>
      </g>

      {/* 덧가루 */}
      {[
        [-100, -92],
        [96, -84],
        [-112, 70],
        [104, 88],
        [20, 124],
        [-44, -126],
      ].map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r="3.2" fill="#fffaf0" opacity="0.85" />
      ))}

      {/* 밀대 */}
      <g ref={pinRef} opacity="0" transform={`translate(0 ${-VIEW})`}>
        <rect x="-96" y="-4" width="192" height="30" rx="15" fill="#000" opacity="0.18" />
        <rect x="-96" y="-16" width="192" height="28" rx="14" fill="#d9ad72" />
        <rect x="-96" y="-16" width="192" height="9" rx="4.5" fill="#ecc994" opacity="0.8" />
        <rect x="-140" y="-10" width="46" height="16" rx="8" fill="#a8743e" />
        <rect x="94" y="-10" width="46" height="16" rx="8" fill="#a8743e" />
      </g>
    </svg>
  );
}
