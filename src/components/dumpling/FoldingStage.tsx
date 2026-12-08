"use client";

// 만두 3단계 그림 — 소가 올라간 동그란 만두피의 아랫반쪽이 위로 접혀 반달 만두가 된다.
// 게이지 한 번: 아랫반쪽이 위로 넘어가 소를 감싸 덮은 뒤 둥근 쪽 가장자리에 비스듬한 주름이 생긴다.
// 덮이면 소는 피 속에 가려지고 대신 봉긋한 배(볼록한 그림자)와 아래 둥근 접힌 선이 보인다.
// 아랫반쪽(피+소 아랫부분)을 가로축(y=0) 기준 세로 배율 s 로 뒤집어 접는 모양을 만든다 (1 = 펼침 · 0 = 세움 · -1 = 완전히 덮음).
// 값은 매 프레임 바뀌므로 ref 로 SVG 속성을 직접 고친다 (다른 단계와 같은 방식).
import { useEffect, useRef } from "react";
import type { StepPhase } from "@/lib/dumpling/steps";
import { BELLY_ARC, BOTTOM_ARC, FOLD_R, PLEATS, TOP_ARC } from "@/lib/dumpling/foldShape";
import { MeatSpecks } from "./MeatMound";

interface FoldingStageProps {
  phase: StepPhase;
  /** 접는 연출이 끝났을 때 */
  onActEnd: () => void;
}

const VIEW = 150;
const R = FOLD_R;
const S_OPEN = 1;
const S_DONE = -1; // 완전히 덮음
const ACT_MS = 1500;

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
const ease = (t: number): number => t * t * (3 - 2 * t);

/** 접힘 정도별 한 장면 */
interface Pose {
  /** 아랫반쪽 세로 배율 */
  s: number;
  /** 가장자리 주름이 보이는 정도 0~1 */
  crimp: number;
  /** 다 접은 뒤 가운데로 자리 잡는 정도 0~1 */
  settle: number;
}

/** 연출 진행 t(0~1) 에서의 모습: 앞 60% 아랫반쪽이 넘어가 덮임 → 뒤 40% 주름이 생기며 가운데로 */
function poseAt(t: number): Pose {
  const fold = ease(clamp01(t / 0.6));
  const finish = ease(clamp01((t - 0.6) / 0.4));
  return { s: lerp(S_OPEN, S_DONE, fold), crimp: finish, settle: finish };
}

export default function FoldingStage({ phase, onActEnd }: FoldingStageProps): React.ReactNode {
  const pieRef = useRef<SVGGElement>(null);
  const bottomRef = useRef<SVGGElement>(null);
  const crimpRef = useRef<SVGGElement>(null);
  const lowerMoundRef = useRef<SVGGElement>(null);
  const domeRef = useRef<SVGGElement>(null);
  const onActEndRef = useRef(onActEnd);

  useEffect((): void => {
    onActEndRef.current = onActEnd;
  }, [onActEnd]);

  const draw = (pose: Pose): void => {
    bottomRef.current?.setAttribute("transform", `scale(1 ${pose.s})`);
    crimpRef.current?.setAttribute("opacity", String(pose.crimp));
    // 아랫반쪽이 넘어가 뒷면이 보이면 그쪽엔 소가 없음 / 덮인 만큼 봉긋한 배가 나타남
    lowerMoundRef.current?.setAttribute("opacity", pose.s > 0 ? "1" : "0");
    domeRef.current?.setAttribute("opacity", String(clamp01(-pose.s)));
    // 반달이 된 만두는 위쪽에 쏠려 있으니 가운데로 내리고 살짝 키움
    pieRef.current?.setAttribute("transform", `translate(0 ${lerp(0, 52, pose.settle)}) scale(${lerp(1, 1.1, pose.settle)})`);
  };

  useEffect((): (() => void) | void => {
    if (phase === "ready") draw(poseAt(0));
    if (phase === "done") draw(poseAt(1));
    if (phase === "miss") {
      // 만두가 덜컹 흔들림 (접힌 정도는 그대로)
      const anim = pieRef.current?.animate(
        [{ opacity: 1 }, { opacity: 0.75 }, { opacity: 1 }, { opacity: 0.75 }, { opacity: 1 }],
        { duration: 380 },
      );
      return (): void => anim?.cancel();
    }
    if (phase !== "acting") return;
    const t0 = performance.now();
    let frame = 0;
    const tick = (now: number): void => {
      const t = Math.min(1, (now - t0) / ACT_MS);
      draw(poseAt(t));
      if (t < 1) frame = requestAnimationFrame(tick);
      else onActEndRef.current();
    };
    frame = requestAnimationFrame(tick);
    return (): void => cancelAnimationFrame(frame);
  }, [phase]);

  return (
    <svg viewBox={`${-VIEW} ${-VIEW} ${VIEW * 2} ${VIEW * 2}`} className="mx-auto w-full max-w-[18rem]" role="img" aria-label="만두피를 반으로 접는 그림">
      <defs>
        <radialGradient id="fold-dough" cx="42%" cy="38%" r="70%">
          <stop offset="0%" stopColor="#fffaf0" />
          <stop offset="100%" stopColor="#f2e3bf" />
        </radialGradient>
        <radialGradient id="fold-meat" cx="40%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#e9a27e" />
          <stop offset="100%" stopColor="#c27553" />
        </radialGradient>
        <clipPath id="fold-upper">
          <rect x={-VIEW} y={-VIEW} width={VIEW * 2} height={VIEW} />
        </clipPath>
        <clipPath id="fold-lower">
          <rect x={-VIEW} y="0" width={VIEW * 2} height={VIEW} />
        </clipPath>
      </defs>

      {/* 도마 */}
      <circle cx="0" cy="6" r="146" fill="#9a6b43" opacity="0.5" />
      <circle cx="0" cy="0" r="142" fill="#b88655" />
      <circle cx="0" cy="0" r="142" fill="none" stroke="#8a5d38" strokeWidth="3" />

      <g ref={pieRef}>
        {/* 접힌 줄 아래로 볼록한 배 (다 덮이면 보임 — 아랫반쪽이 넘어가기 전엔 아랫반쪽에 가려짐) */}
        <path d={`${BELLY_ARC} Z`} fill="url(#fold-dough)" />
        <path d={BELLY_ARC} fill="none" stroke="#e3d1a6" strokeWidth="3" strokeLinecap="round" />

        {/* 윗반쪽 (그대로) — 피 + 소 윗부분 */}
        <path d={`${TOP_ARC} Z`} fill="url(#fold-dough)" />
        <path d={TOP_ARC} fill="none" stroke="#e3d1a6" strokeWidth="3" strokeLinecap="round" />
        <g clipPath="url(#fold-upper)">
          <Mound />
        </g>

        {/* 아랫반쪽 — 가로축을 기준으로 뒤집혀 위로 덮임 (뒷면은 소 없이 매끈한 피) */}
        <g ref={bottomRef}>
          <path d={`${BOTTOM_ARC} Z`} fill="url(#fold-dough)" />
          <path d={BOTTOM_ARC} fill="none" stroke="#e3d1a6" strokeWidth="3" strokeLinecap="round" />
          <g ref={lowerMoundRef} clipPath="url(#fold-lower)">
            <Mound />
          </g>
        </g>

        {/* 소를 감싼 봉긋한 배 — 덮인 피 아래로 소 모양이 은은하게 올라옴 */}
        <g ref={domeRef} opacity="0">
          <ellipse cx="0" cy="-42" rx="62" ry="34" fill="#e4cfa3" opacity="0.5" />
          <ellipse cx="-10" cy="-50" rx="40" ry="20" fill="#fffaf0" opacity="0.65" />
        </g>

        {/* 가장자리 주름 (반달 둥근 쪽) — 안쪽 이음선 + 비스듬한 주름줄 + 가장자리 작은 물결 */}
        <g ref={crimpRef} opacity="0">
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
            <circle key={`b${a}`} cx={Math.cos(-(a + 0.09)) * (R - 1)} cy={Math.sin(-(a + 0.09)) * (R - 1)} r="4.5" fill="url(#fold-dough)" stroke="#e3d1a6" strokeWidth="2" />
          ))}
        </g>
      </g>
    </svg>
  );
}

/** 가운데 소 (윗·아랫반쪽이 각자 자기 쪽만 잘라 그림) — FillingStage 의 소와 같은 모양 */
function Mound(): React.ReactNode {
  return (
    <g transform="translate(0 -4)">
      <ellipse cx="0" cy="8" rx="52" ry="40" fill="#8f5a40" opacity="0.35" />
      <ellipse cx="0" cy="0" rx="50" ry="38" fill="url(#fold-meat)" stroke="#a8603f" strokeWidth="3" />
      <MeatSpecks />
    </g>
  );
}
