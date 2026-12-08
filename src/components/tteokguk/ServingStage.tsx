"use client";

// 떡국 4단계 그림 — 빈 그릇에 국자로 국물을 붓고, 썬 떡이 떠오르고, 고명(지단·파·고기·김)이 차례로 올라 완성.
import { useRef } from "react";
import { clamp01, ease, lerp, segment } from "@/lib/cooking/ease";
import { BROTH_RADIUS, SLICE_SPOTS, TOPPING_SPOTS, type ToppingKind } from "@/lib/tteokguk/layout";
import type { StepPhase } from "@/lib/cooking/steps";
import { useStageAnimation } from "../cooking/useStageAnimation";

interface ServingStageProps {
  phase: StepPhase;
  onActEnd: () => void;
}

const VIEW = 150;
const ACT_MS = 2400;

function ToppingShape({ kind }: { kind: ToppingKind }): React.ReactNode {
  switch (kind) {
    case "yellow":
      return <rect x="-11" y="-2.5" width="22" height="5" rx="2.5" fill="#f5d44b" />;
    case "white":
      return <rect x="-11" y="-2.5" width="22" height="5" rx="2.5" fill="#fff6dc" stroke="#eadfbb" strokeWidth="1.2" />;
    case "scallion":
      return <circle r="4.5" fill="#b9dc8a" stroke="#5f9d43" strokeWidth="2" />;
    case "beef":
      return <circle r="5.5" fill="#8a4a35" />;
    case "nori":
      return <rect x="-5" y="-2" width="10" height="4" rx="1" fill="#1f2a24" />;
  }
}

export default function ServingStage({ phase, onActEnd }: ServingStageProps): React.ReactNode {
  const brothRef = useRef<SVGCircleElement>(null);
  const ladleRef = useRef<SVGGElement>(null);
  const slicesRef = useRef<(SVGGElement | null)[]>([]);
  const toppingsRef = useRef<(SVGGElement | null)[]>([]);
  const shakeRef = useRef<SVGGElement>(null);

  const draw = (p: number): void => {
    // 0~0.35 국물이 차오름(국자가 기울어 붓다가 물러남) · 0.35~0.62 떡 · 0.62~1 고명
    brothRef.current?.setAttribute("r", String(BROTH_RADIUS * ease(segment(p, 0, 0.35))));
    const tilt = lerp(-8, -42, ease(segment(p, 0, 0.3)));
    ladleRef.current?.setAttribute("transform", `translate(64 -64) rotate(${tilt})`);
    ladleRef.current?.setAttribute("opacity", String(1 - clamp01(segment(p, 0.4, 0.5))));
    slicesRef.current.forEach((el, i) => {
      const s = ease(segment(p, 0.35 + i * 0.012, 0.35 + i * 0.012 + 0.12));
      const spot = SLICE_SPOTS[i];
      if (!el || !spot) return;
      el.setAttribute("transform", `translate(${spot.x} ${spot.y}) rotate(${spot.rot}) scale(${lerp(0.2, 1, s)})`);
      el.setAttribute("opacity", String(s));
    });
    toppingsRef.current.forEach((el, i) => {
      const s = ease(segment(p, 0.62 + i * 0.015, 0.62 + i * 0.015 + 0.14));
      const spot = TOPPING_SPOTS[i];
      if (!el || !spot) return;
      el.setAttribute("transform", `translate(${spot.x} ${spot.y - (1 - s) * 18}) rotate(${spot.rot}) scale(${lerp(0.3, 1, s)})`);
      el.setAttribute("opacity", String(s));
    });
  };
  useStageAnimation(phase, ACT_MS, draw, onActEnd, shakeRef);

  return (
    <svg viewBox={`${-VIEW} ${-VIEW} ${VIEW * 2} ${VIEW * 2}`} className="mx-auto w-full max-w-[18rem]" role="img" aria-label="떡국을 그릇에 담는 그림">
      <circle cx="0" cy="6" r="146" fill="#9a6b43" opacity="0.5" />
      <circle cx="0" cy="0" r="142" fill="#b88655" />
      <circle cx="0" cy="0" r="142" fill="none" stroke="#8a5d38" strokeWidth="3" />
      <g ref={shakeRef}>
        {/* 그릇 */}
        <circle cx="0" cy="5" r="130" fill="#000" opacity="0.16" />
        <circle cx="0" cy="0" r="128" fill="#f4efe4" stroke="#cfc6b0" strokeWidth="3" />
        <circle cx="0" cy="0" r="118" fill="none" stroke="#4a6fa5" strokeWidth="5" />
        <circle cx="0" cy="0" r="108" fill="#ebe4d2" />
        {/* 국물 */}
        <circle ref={brothRef} cx="0" cy="0" r="0" fill="#e6c98a" />
        {/* 떡 */}
        {SLICE_SPOTS.map((s, i) => (
          <g
            key={`${s.x},${s.y}`}
            ref={(el): void => {
              slicesRef.current[i] = el;
            }}
            opacity="0"
          >
            <ellipse cx="0" cy="0" rx="9" ry="21" fill="#fffdf6" stroke="#e0d5bb" strokeWidth="2.2" />
          </g>
        ))}
        {/* 고명 */}
        {TOPPING_SPOTS.map((t, i) => (
          <g
            key={`${t.kind}${t.x},${t.y}`}
            ref={(el): void => {
              toppingsRef.current[i] = el;
            }}
            opacity="0"
          >
            <ToppingShape kind={t.kind} />
          </g>
        ))}
        {/* 국자 */}
        <g ref={ladleRef}>
          <rect x="0" y="-5" width="100" height="10" rx="5" fill="#c99a5b" stroke="#8a6338" strokeWidth="2" />
          <circle cx="0" cy="0" r="18" fill="#8d94a6" stroke="#5c6272" strokeWidth="3" />
          <circle cx="0" cy="0" r="11" fill="#e6c98a" />
        </g>
      </g>
    </svg>
  );
}
