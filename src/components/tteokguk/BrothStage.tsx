"use client";

// 떡국 2단계 그림 — 위에서 내려다본 냄비 속 국물. 게이지를 맞추면 국자가 빙글빙글 돌고 국물이 진하게 우러난다.
import { useRef } from "react";
import { ease, lerp } from "@/lib/cooking/ease";
import type { StepPhase } from "@/lib/cooking/steps";
import { useStageAnimation } from "../cooking/useStageAnimation";

interface BrothStageProps {
  phase: StepPhase;
  onActEnd: () => void;
}

const VIEW = 150;
const ACT_MS = 2200;
const TURNS = 2; // 국자가 도는 바퀴 수
const PALE: readonly [number, number, number] = [239, 227, 196];
const RICH: readonly [number, number, number] = [216, 168, 90];
const BUBBLES: readonly (readonly [number, number, number])[] = [
  [-60, -40, 5],
  [48, -62, 4],
  [70, 22, 6],
  [-30, 58, 4],
  [10, -8, 3.5],
  [-78, 20, 4.5],
];

const mix = (t: number): string => `rgb(${PALE.map((c, i) => Math.round(lerp(c, RICH[i] ?? c, t))).join(",")})`;

export default function BrothStage({ phase, onActEnd }: BrothStageProps): React.ReactNode {
  const brothRef = useRef<SVGCircleElement>(null);
  const swirlRef = useRef<SVGGElement>(null);
  const ladleRef = useRef<SVGGElement>(null);
  const bubblesRef = useRef<SVGGElement>(null);
  const shakeRef = useRef<SVGGElement>(null);

  const draw = (p: number): void => {
    const angle = ease(p) * 360 * TURNS;
    brothRef.current?.setAttribute("fill", mix(ease(p)));
    swirlRef.current?.setAttribute("transform", `rotate(${angle})`);
    ladleRef.current?.setAttribute("transform", `rotate(${angle})`);
    bubblesRef.current?.setAttribute("opacity", String(0.35 + 0.65 * p));
  };
  useStageAnimation(phase, ACT_MS, draw, onActEnd, shakeRef);

  return (
    <svg viewBox={`${-VIEW} ${-VIEW} ${VIEW * 2} ${VIEW * 2}`} className="mx-auto w-full max-w-[18rem]" role="img" aria-label="냄비에서 국자로 국물을 우리는 그림">
      <g ref={shakeRef}>
        {/* 냄비 (위에서 본 모양) */}
        <circle cx="0" cy="6" r="146" fill="#2f333d" opacity="0.5" />
        <circle cx="0" cy="0" r="142" fill="#5a6070" />
        <circle cx="0" cy="0" r="142" fill="none" stroke="#7b8294" strokeWidth="5" />
        <circle cx="0" cy="0" r="124" fill="#3f4452" />
        <circle ref={brothRef} cx="0" cy="0" r="116" fill={mix(0)} />
        {/* 국물이 도는 결 + 안에 든 다시마·무·파 — 국자와 같이 돎 */}
        <g ref={swirlRef}>
          <path d="M 0 -96 A 96 96 0 0 1 96 0" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" opacity="0.35" />
          <path d="M 0 96 A 96 96 0 0 1 -96 0" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" opacity="0.35" />
          <path d="M 0 -62 A 62 62 0 0 1 62 0" fill="none" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.3" />
          <path d="M 0 62 A 62 62 0 0 1 -62 0" fill="none" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.3" />
          <rect x="-84" y="-30" width="34" height="22" rx="5" fill="#2f4a3a" transform="rotate(-20 -67 -19)" />
          <rect x="44" y="34" width="30" height="20" rx="5" fill="#2f4a3a" transform="rotate(25 59 44)" />
          <circle cx="30" cy="-58" r="14" fill="#f7f3e6" stroke="#dcd3b8" strokeWidth="2.5" />
          <circle cx="-48" cy="52" r="13" fill="#f7f3e6" stroke="#dcd3b8" strokeWidth="2.5" />
          <circle cx="76" cy="-16" r="5" fill="#7fae5b" />
          <circle cx="-22" cy="-82" r="5" fill="#7fae5b" />
        </g>
        <g ref={bubblesRef} opacity="0.35">
          {BUBBLES.map(([x, y, r]) => (
            <circle key={`${x},${y}`} cx={x} cy={y} r={r} fill="none" stroke="#ffffff" strokeWidth="2" />
          ))}
        </g>
        {/* 국자: 국물 속 끝(국자 머리)에서 냄비 밖으로 뻗은 손잡이 — 가운데를 축으로 돎 */}
        <g ref={ladleRef}>
          <rect x="52" y="-5" width="100" height="10" rx="5" fill="#c99a5b" stroke="#8a6338" strokeWidth="2" />
          <circle cx="52" cy="0" r="17" fill="#8d94a6" stroke="#5c6272" strokeWidth="3" />
          <circle cx="52" cy="0" r="10" fill="#6b7284" />
        </g>
      </g>
    </svg>
  );
}
