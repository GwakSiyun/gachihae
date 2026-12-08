"use client";

// 만두 2단계 그림 — 매끈한 만두피 위로 숟가락이 기울어 소를 떨어뜨리고, 소가 봉긋하게 올라앉는다.
// 숟가락·소 위치는 매 프레임 바뀌므로 ref 로 SVG 속성을 직접 고친다 (DoughStage 와 같은 방식).
import { useEffect, useRef } from "react";
import { doughPath } from "@/lib/dumpling/doughShape";
import type { StepPhase } from "@/lib/dumpling/steps";

interface FillingStageProps {
  phase: StepPhase;
  /** 소가 다 올라갔을 때 */
  onActEnd: () => void;
}

const VIEW = 150;
const ACT_MS = 1100;
const FLAT = doughPath(1);
const SPOON_REST = { x: 62, y: -104, rot: 0 };
const SPOON_TILT = { x: 30, y: -62, rot: -32 };
const BOWL = { x: -22, y: 8 }; // 숟가락 기준 소 담긴 자리

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
const ease = (t: number): number => t * t * (3 - 2 * t);

export default function FillingStage({ phase, onActEnd }: FillingStageProps): React.ReactNode {
  const spoonRef = useRef<SVGGElement>(null);
  const ballRef = useRef<SVGGElement>(null);
  const moundRef = useRef<SVGGElement>(null);
  const doughRef = useRef<SVGGElement>(null);
  const onActEndRef = useRef(onActEnd);

  useEffect((): void => {
    onActEndRef.current = onActEnd;
  }, [onActEnd]);

  // 한 장면 그리기. t: 0~1 (연출 진행) · filled: 소가 이미 올라앉았는지
  const draw = (t: number, filled: boolean): void => {
    // 0~0.4 숟가락이 기울며 다가옴 · 0.4~0.7 소가 떨어짐 · 0.7~1 소가 봉긋 + 숟가락 물러남
    const come = ease(clamp01(t / 0.4));
    const leave = ease(clamp01((t - 0.7) / 0.3));
    const sx = lerp(lerp(SPOON_REST.x, SPOON_TILT.x, come), SPOON_REST.x, leave);
    const sy = lerp(lerp(SPOON_REST.y, SPOON_TILT.y, come), SPOON_REST.y, leave);
    const sr = lerp(lerp(SPOON_REST.rot, SPOON_TILT.rot, come), SPOON_REST.rot, leave);
    spoonRef.current?.setAttribute("transform", `translate(${sx} ${sy}) rotate(${sr})`);

    // 소 덩어리: 떨어지기 전엔 숟가락 위, 떨어질 땐 가운데로, 떨어진 뒤엔 숨김 (대신 봉긋한 소)
    const fall = ease(clamp01((t - 0.4) / 0.3));
    const ballX = lerp(sx + BOWL.x, 0, fall);
    const ballY = lerp(sy + BOWL.y, -4, fall);
    ballRef.current?.setAttribute("transform", `translate(${ballX} ${ballY})`);
    ballRef.current?.setAttribute("opacity", filled || t >= 0.7 ? "0" : "1");

    // 봉긋한 소: 떨어진 직후 납작하게 퍼졌다가 살짝 솟아오름
    const grow = ease(clamp01((t - 0.7) / 0.3));
    const scaleX = filled ? 1 : lerp(0.3, 1, grow);
    const scaleY = filled ? 1 : lerp(0.25, 1, grow) * (1 + 0.12 * Math.sin(grow * Math.PI));
    moundRef.current?.setAttribute("transform", `scale(${scaleX} ${scaleY})`);
    moundRef.current?.setAttribute("opacity", filled || t >= 0.7 ? "1" : "0");
  };

  useEffect((): (() => void) | void => {
    if (phase === "ready") draw(0, false);
    if (phase === "done") draw(1, true);
    if (phase === "miss") {
      // 숟가락이 덜덜 — 소가 엉뚱한 데로 흔들려 못 올림
      const anim = spoonRef.current?.animate(
        [{ transform: "translate(0,0)" }, { transform: "translate(-7px,3px)" }, { transform: "translate(7px,-3px)" }, { transform: "translate(-4px,2px)" }, { transform: "translate(0,0)" }],
        { duration: 380 },
      );
      return (): void => anim?.cancel();
    }
    if (phase !== "acting") return;
    const t0 = performance.now();
    let frame = 0;
    const tick = (now: number): void => {
      const t = Math.min(1, (now - t0) / ACT_MS);
      draw(t, false);
      if (t < 1) frame = requestAnimationFrame(tick);
      else onActEndRef.current();
    };
    frame = requestAnimationFrame(tick);
    return (): void => cancelAnimationFrame(frame);
  }, [phase]);

  return (
    <svg viewBox={`${-VIEW} ${-VIEW} ${VIEW * 2} ${VIEW * 2}`} className="mx-auto w-full max-w-[18rem]" role="img" aria-label="만두피 위에 소를 올리는 그림">
      <defs>
        <radialGradient id="fill-dough" cx="42%" cy="38%" r="70%">
          <stop offset="0%" stopColor="#fffaf0" />
          <stop offset="100%" stopColor="#f2e3bf" />
        </radialGradient>
        <radialGradient id="fill-meat" cx="40%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#e9a27e" />
          <stop offset="100%" stopColor="#c27553" />
        </radialGradient>
      </defs>

      {/* 도마 + 만두피 */}
      <circle cx="0" cy="6" r="146" fill="#9a6b43" opacity="0.5" />
      <circle cx="0" cy="0" r="142" fill="#b88655" />
      <circle cx="0" cy="0" r="142" fill="none" stroke="#8a5d38" strokeWidth="3" />
      <g ref={doughRef}>
        <path d={FLAT} fill="url(#fill-dough)" stroke="#e3d1a6" strokeWidth="3" />
        <path d={FLAT} fill="none" stroke="#fffdf6" strokeWidth="5" opacity="0.7" transform="scale(0.93)" />
      </g>

      {/* 봉긋하게 올라앉은 소 */}
      <g transform="translate(0 -4)">
        <g ref={moundRef} opacity="0">
          <ellipse cx="0" cy="8" rx="52" ry="40" fill="#8f5a40" opacity="0.35" />
          <ellipse cx="0" cy="0" rx="50" ry="38" fill="url(#fill-meat)" stroke="#a8603f" strokeWidth="3" />
          <MeatSpecks />
        </g>
      </g>

      {/* 떨어지는 소 덩어리 */}
      <g ref={ballRef}>
        <ellipse cx="0" cy="0" rx="22" ry="16" fill="url(#fill-meat)" stroke="#a8603f" strokeWidth="2.5" />
        <circle cx="-6" cy="-3" r="3" fill="#7fae5b" />
        <circle cx="7" cy="2" r="2.6" fill="#7fae5b" />
      </g>

      {/* 숟가락 */}
      <g ref={spoonRef} transform={`translate(${SPOON_REST.x} ${SPOON_REST.y})`}>
        <rect x="-4" y="6" width="120" height="9" rx="4.5" fill="#d9ad72" transform="rotate(-8)" />
        <ellipse cx={BOWL.x} cy={BOWL.y + 8} rx="32" ry="17" fill="#e8c18a" stroke="#b98757" strokeWidth="3" />
      </g>
    </svg>
  );
}

/** 소 속 알갱이 (부추 초록 · 다진 고기 분홍 · 진한 점) */
function MeatSpecks(): React.ReactNode {
  const specks: readonly { x: number; y: number; r: number; c: string }[] = [
    { x: -24, y: -10, r: 4, c: "#7fae5b" },
    { x: 8, y: -18, r: 3.6, c: "#7fae5b" },
    { x: 26, y: -2, r: 4.2, c: "#7fae5b" },
    { x: -8, y: 10, r: 3.4, c: "#7fae5b" },
    { x: 18, y: 14, r: 3, c: "#8a4a35" },
    { x: -30, y: 8, r: 3, c: "#8a4a35" },
    { x: -4, y: -6, r: 3.4, c: "#f0b9a0" },
    { x: 14, y: -8, r: 3, c: "#f0b9a0" },
  ];
  return (
    <>
      {specks.map((s) => (
        <circle key={`${s.x},${s.y}`} cx={s.x} cy={s.y} r={s.r} fill={s.c} opacity="0.9" />
      ))}
    </>
  );
}
