"use client";

// 떡국 3단계 그림 — 도마 위 네 접시에 손질 전 재료(달걀 · 대파 · 고깃덩이 · 김 한 장)가 놓여 있다.
// 게이지를 맞추면 접시마다 차례로 손질돼(지단 채 · 송송 파 · 다진 고기 · 부순 김) 고명이 된다.
import { useRef } from "react";
import { clamp01, ease, lerp, segment } from "@/lib/cooking/ease";
import type { StepPhase } from "@/lib/cooking/steps";
import { useStageAnimation } from "../cooking/useStageAnimation";

interface ToppingsStageProps {
  phase: StepPhase;
  onActEnd: () => void;
}

const VIEW = 150;
const ACT_MS = 1700;
const PLATE_R = 46;
const PLATES: readonly { x: number; y: number; kind: "egg" | "scallion" | "beef" | "nori" }[] = [
  { x: -62, y: -62, kind: "egg" },
  { x: 62, y: -62, kind: "scallion" },
  { x: -62, y: 62, kind: "beef" },
  { x: 62, y: 62, kind: "nori" },
];

/** 접시 위 알갱이 자리 (접시 가운데 기준) — 고정 값 */
const PILE: readonly (readonly [number, number, number])[] = [
  [-16, -12, 20],
  [10, -18, -35],
  [18, 6, 60],
  [-8, 12, -10],
  [0, -2, 40],
  [-22, 8, 70],
  [20, -4, -60],
  [4, 20, 15],
  [-6, -26, 80],
];

/** 손질 전 재료 (접시 가운데 기준) */
function Raw({ kind }: { kind: "egg" | "scallion" | "beef" | "nori" }): React.ReactNode {
  switch (kind) {
    case "egg":
      return (
        <>
          <ellipse cx="-13" cy="3" rx="14" ry="19" fill="#fffdf6" stroke="#e0d5bb" strokeWidth="2.5" transform="rotate(-12 -13 3)" />
          <ellipse cx="14" cy="-2" rx="14" ry="19" fill="#fffdf6" stroke="#e0d5bb" strokeWidth="2.5" transform="rotate(14 14 -2)" />
        </>
      );
    case "scallion":
      return (
        <>
          {[-12, 0, 12].map((y, i) => (
            <g key={y} transform={`rotate(${(i - 1) * 7} 0 ${y})`}>
              <rect x="-30" y={y - 3.5} width="60" height="7" rx="3.5" fill="#7fae5b" />
              <rect x="-30" y={y - 3.5} width="14" height="7" rx="3.5" fill="#f1f6e4" />
            </g>
          ))}
        </>
      );
    case "beef":
      return (
        <>
          <rect x="-22" y="-15" width="44" height="30" rx="11" fill="#b8694a" stroke="#8a4a35" strokeWidth="2.5" />
          <path d="M -12 -6 Q 0 -12 12 -4 M -14 6 Q -2 12 14 5" fill="none" stroke="#e6b39a" strokeWidth="3" strokeLinecap="round" />
        </>
      );
    case "nori":
      return (
        <>
          <rect x="-21" y="-21" width="42" height="42" rx="3" fill="#1f2a24" stroke="#0f1612" strokeWidth="2" />
          <path d="M -21 -7 H 21 M -21 7 H 21" stroke="#2f4036" strokeWidth="2" />
        </>
      );
  }
}

function Pile({ kind }: { kind: "egg" | "scallion" | "beef" | "nori" }): React.ReactNode {
  return (
    <>
      {PILE.map(([x, y, rot], i) => {
        const key = `${x},${y}`;
        if (kind === "egg")
          return i % 3 === 2 ? (
            <rect key={key} x="-12" y="-2.5" width="24" height="5" rx="2.5" fill="#fff6dc" stroke="#eadfbb" strokeWidth="1.2" transform={`translate(${x} ${y}) rotate(${rot})`} />
          ) : (
            <rect key={key} x="-12" y="-2.5" width="24" height="5" rx="2.5" fill="#f5d44b" transform={`translate(${x} ${y}) rotate(${rot})`} />
          );
        if (kind === "scallion") return <circle key={key} cx={x} cy={y} r="5" fill="#b9dc8a" stroke="#5f9d43" strokeWidth="2.2" />;
        if (kind === "beef") return <circle key={key} cx={x} cy={y} r={5 + (i % 3)} fill={i % 2 ? "#8a4a35" : "#a9623f"} />;
        return <rect key={key} x="-5" y="-2" width="10" height="4" rx="1" fill="#1f2a24" transform={`translate(${x} ${y}) rotate(${rot})`} />;
      })}
    </>
  );
}

export default function ToppingsStage({ phase, onActEnd }: ToppingsStageProps): React.ReactNode {
  const rawRef = useRef<(SVGGElement | null)[]>([]);
  const pilesRef = useRef<(SVGGElement | null)[]>([]);
  const shakeRef = useRef<SVGGElement>(null);

  const draw = (p: number): void => {
    // 접시마다 차례로: 손질 전 재료가 사라지고(앞 절반) 고명이 소복이 올라옴(뒤 절반)
    PLATES.forEach((_, i) => {
      const s = ease(segment(p, i * 0.2, i * 0.2 + 0.32));
      const raw = rawRef.current[i];
      const pile = pilesRef.current[i];
      raw?.setAttribute("opacity", String(1 - clamp01(s * 2)));
      raw?.setAttribute("transform", `scale(${lerp(1, 0.7, clamp01(s * 2))})`);
      pile?.setAttribute("opacity", String(clamp01(s * 2 - 1)));
      pile?.setAttribute("transform", `scale(${lerp(0.4, 1, clamp01(s * 2 - 1))})`);
    });
  };
  useStageAnimation(phase, ACT_MS, draw, onActEnd, shakeRef);

  return (
    <svg viewBox={`${-VIEW} ${-VIEW} ${VIEW * 2} ${VIEW * 2}`} className="mx-auto w-full max-w-[18rem]" role="img" aria-label="떡국 고명 재료를 접시에 준비하는 그림">
      <circle cx="0" cy="6" r="146" fill="#9a6b43" opacity="0.5" />
      <circle cx="0" cy="0" r="142" fill="#b88655" />
      <circle cx="0" cy="0" r="142" fill="none" stroke="#8a5d38" strokeWidth="3" />
      <g ref={shakeRef}>
        {PLATES.map((pl, i) => (
          <g key={pl.kind} transform={`translate(${pl.x} ${pl.y})`}>
            <circle cx="0" cy="3" r={PLATE_R} fill="#000" opacity="0.16" />
            <circle cx="0" cy="0" r={PLATE_R} fill="#fbf8f0" stroke="#e0d8c4" strokeWidth="3" />
            <circle cx="0" cy="0" r={PLATE_R - 7} fill="none" stroke="#efe8d6" strokeWidth="2" />
            <g
              ref={(el): void => {
                rawRef.current[i] = el;
              }}
            >
              <Raw kind={pl.kind} />
            </g>
            <g
              ref={(el): void => {
                pilesRef.current[i] = el;
              }}
            >
              <Pile kind={pl.kind} />
            </g>
          </g>
        ))}
      </g>
    </svg>
  );
}
