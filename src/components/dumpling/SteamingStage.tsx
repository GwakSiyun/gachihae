"use client";

// 만두 4단계 그림 — 대나무 찜기 안 배춧잎 위에 완성된 만두. 게이지를 맞추면 김이 모락모락 올라오고,
// 만두 피가 쫀득하게 윤기 나며 소가 은은하게 비친다. (찜기는 위에서 내려다본 모양)
// 김·윤기는 매 프레임 바뀌므로 ref 로 SVG 속성을 직접 고친다 (다른 단계와 같은 방식).
import { useEffect, useRef } from "react";
import { BELLY_ARC, FOLD_R, PLEATS, TOP_ARC } from "@/lib/dumpling/foldShape";
import type { StepPhase } from "@/lib/dumpling/steps";

interface SteamingStageProps {
  phase: StepPhase;
  /** 찌는 연출이 끝났을 때 */
  onActEnd: () => void;
}

const VIEW = 150;
const R = FOLD_R;
const ACT_MS = 1800;
const STEAM_X: readonly number[] = [-46, 0, 46];
const SCALE = 0.62; // 만두를 찜기 안에 들어가게 줄임

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));

export default function SteamingStage({ phase, onActEnd }: SteamingStageProps): React.ReactNode {
  const glossRef = useRef<SVGGElement>(null);
  const steamRef = useRef<(SVGPathElement | null)[]>([]);
  const wrapRef = useRef<SVGGElement>(null);
  const onActEndRef = useRef(onActEnd);

  useEffect((): void => {
    onActEndRef.current = onActEnd;
  }, [onActEnd]);

  // gloss: 윤기·비침 정도 0~1 · steam: 김 세기 0~1 · time: 김이 흐르는 시간(초)
  const draw = (gloss: number, steam: number, time: number): void => {
    glossRef.current?.setAttribute("opacity", String(gloss));
    steamRef.current.forEach((el, i) => {
      if (!el) return;
      const phaseT = (time * 0.55 + i / STEAM_X.length) % 1; // 0 → 1 올라가며 사라짐
      const x = (STEAM_X[i] ?? 0) + Math.sin((time + i) * 2) * 6;
      el.setAttribute("transform", `translate(${x} ${-30 - phaseT * 70})`);
      el.setAttribute("opacity", String(steam * Math.sin(phaseT * Math.PI) * 0.85));
    });
  };

  useEffect((): (() => void) | void => {
    if (phase === "ready") draw(0, 0, 0);
    if (phase === "miss") {
      // 김이 푸시시 — 찜기가 덜컹
      const anim = wrapRef.current?.animate(
        [{ transform: "translateX(0)" }, { transform: "translateX(-8px)" }, { transform: "translateX(8px)" }, { transform: "translateX(-4px)" }, { transform: "translateX(0)" }],
        { duration: 380 },
      );
      return (): void => anim?.cancel();
    }
    if (phase !== "acting" && phase !== "done") return;
    const t0 = performance.now();
    let frame = 0;
    let ended = false;
    const tick = (now: number): void => {
      const elapsed = now - t0;
      const p = phase === "done" ? 1 : clamp01(elapsed / ACT_MS);
      // 찌는 동안 김이 점점 세지고, 다 쪄지면 은은하게 계속
      draw(p, phase === "done" ? 0.55 : p, elapsed / 1000);
      if (phase === "acting" && p >= 1 && !ended) {
        ended = true;
        onActEndRef.current();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return (): void => cancelAnimationFrame(frame);
  }, [phase]);

  return (
    <svg viewBox={`${-VIEW} ${-VIEW} ${VIEW * 2} ${VIEW * 2}`} className="mx-auto w-full max-w-[18rem]" role="img" aria-label="찜기에서 만두를 찌는 그림">
      <defs>
        <radialGradient id="steam-dough" cx="42%" cy="38%" r="70%">
          <stop offset="0%" stopColor="#fffaf0" />
          <stop offset="100%" stopColor="#f2e3bf" />
        </radialGradient>
        <radialGradient id="steam-leaf" cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#a9cf7c" />
          <stop offset="100%" stopColor="#7fae5b" />
        </radialGradient>
      </defs>

      <g ref={wrapRef}>
        {/* 찜기: 겉 대나무 테두리 + 속 대나무 살 + 배춧잎 */}
        <circle cx="0" cy="6" r="146" fill="#6b4a2c" opacity="0.5" />
        <circle cx="0" cy="0" r="142" fill="#c99a5b" />
        <circle cx="0" cy="0" r="142" fill="none" stroke="#8a6338" strokeWidth="5" />
        <circle cx="0" cy="0" r="126" fill="#e0b97b" stroke="#a87a45" strokeWidth="3" />
        {[-90, -60, -30, 0, 30, 60, 90].map((y) => (
          <line key={y} x1={-Math.sqrt(126 * 126 - y * y)} y1={y} x2={Math.sqrt(126 * 126 - y * y)} y2={y} stroke="#b88a4f" strokeWidth="2.5" opacity="0.7" />
        ))}
        <ellipse cx="0" cy="8" rx="98" ry="84" fill="url(#steam-leaf)" stroke="#6f9a4e" strokeWidth="3" />
        <path d="M 0 -70 L 0 80 M 0 -30 L -40 -52 M 0 -30 L 40 -52 M 0 10 L -50 -8 M 0 10 L 50 -8 M 0 46 L -42 32 M 0 46 L 42 32" stroke="#92bb68" strokeWidth="3" fill="none" strokeLinecap="round" />

        {/* 만두 (접은 반달 · 주름) — 윤기는 찌는 동안 켜짐 */}
        <g transform={`translate(0 14) scale(${SCALE})`}>
          <path d={`${BELLY_ARC} Z`} fill="url(#steam-dough)" />
          <path d={BELLY_ARC} fill="none" stroke="#e3d1a6" strokeWidth="3" strokeLinecap="round" />
          <path d={`${TOP_ARC} Z`} fill="url(#steam-dough)" />
          <path d={TOP_ARC} fill="none" stroke="#e3d1a6" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="0" cy="-42" rx="62" ry="34" fill="#e4cfa3" opacity="0.5" />
          <ellipse cx="-10" cy="-50" rx="40" ry="20" fill="#fffaf0" opacity="0.65" />
          <path d={`M ${-(R - 20)} 0 A ${R - 20} ${R - 20} 0 0 1 ${R - 20} 0`} fill="none" stroke="#e3d1a6" strokeWidth="3" strokeLinecap="round" />
          {PLEATS.map((a) => (
            <line
              key={a}
              x1={Math.cos(-a) * (R - 20)}
              y1={Math.sin(-a) * (R - 20)}
              x2={Math.cos(-(a + 0.07)) * (R - 3)}
              y2={Math.sin(-(a + 0.07)) * (R - 3)}
              stroke="#d9c394"
              strokeWidth="3"
              strokeLinecap="round"
            />
          ))}
          {PLEATS.map((a) => (
            <circle key={`b${a}`} cx={Math.cos(-(a + 0.09)) * (R - 1)} cy={Math.sin(-(a + 0.09)) * (R - 1)} r="4.5" fill="url(#steam-dough)" stroke="#e3d1a6" strokeWidth="2" />
          ))}
          {/* 쪄진 윤기·비침 — 따뜻한 빛 + 반짝 하이라이트 */}
          <g ref={glossRef} opacity="0">
            <path d={`${TOP_ARC} Z`} fill="#ffe9b8" opacity="0.28" />
            <ellipse cx="-34" cy="-70" rx="30" ry="9" fill="#ffffff" opacity="0.8" transform="rotate(-18 -34 -70)" />
            <ellipse cx="22" cy="-50" rx="8" ry="4" fill="#ffffff" opacity="0.7" />
          </g>
        </g>

        {/* 김 */}
        {STEAM_X.map((x, i) => (
          <path
            key={x}
            ref={(el): void => {
              steamRef.current[i] = el;
            }}
            d="M 0 0 C 16 -14 -16 -30 0 -44 C 16 -58 -16 -72 0 -86"
            fill="none"
            stroke="#ffffff"
            strokeWidth="9"
            strokeLinecap="round"
            opacity="0"
          />
        ))}
      </g>
    </svg>
  );
}
