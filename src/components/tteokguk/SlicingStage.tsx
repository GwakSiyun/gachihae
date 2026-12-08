"use client";

// 떡국 1단계 그림 — 길쭉한 가래떡을 칼이 왼쪽에서 오른쪽으로 쓱쓱 지나가며 어슷하게 썬 얇은 떡으로 만든다.
// 칼이 지나간 왼쪽은 "썬 떡", 오른쪽은 아직 "긴 가래떡" — 칼 위치로 두 모양을 잘라(clip) 겹친다.
import { useRef } from "react";
import { ease, lerp } from "@/lib/cooking/ease";
import type { StepPhase } from "@/lib/cooking/steps";
import { useStageAnimation } from "../cooking/useStageAnimation";

interface SlicingStageProps {
  phase: StepPhase;
  onActEnd: () => void;
}

const VIEW = 150;
const ACT_MS = 1600;
const KNIFE_START = -128;
const KNIFE_END = 128;
const SLICE_COUNT = 12;
const SLICE_GAP = 22;
const SLICES: readonly number[] = Array.from({ length: SLICE_COUNT }, (_, i) => -121 + i * SLICE_GAP);

export default function SlicingStage({ phase, onActEnd }: SlicingStageProps): React.ReactNode {
  const ropeClipRef = useRef<SVGRectElement>(null);
  const sliceClipRef = useRef<SVGRectElement>(null);
  const knifeRef = useRef<SVGGElement>(null);
  const shakeRef = useRef<SVGGElement>(null);

  const draw = (p: number): void => {
    const x = lerp(KNIFE_START, KNIFE_END, ease(p));
    ropeClipRef.current?.setAttribute("x", String(x));
    ropeClipRef.current?.setAttribute("width", String(Math.max(0, VIEW - x)));
    sliceClipRef.current?.setAttribute("width", String(Math.max(0, x + VIEW)));
    // 칼은 쓱쓱 위아래로 내리치며 이동 (p=0, 1 에선 쉬는 자리)
    const chop = p > 0 && p < 1 ? Math.abs(Math.sin(p * Math.PI * 9)) * 22 : 0;
    knifeRef.current?.setAttribute("transform", `translate(${x} ${-26 + chop})`);
  };
  useStageAnimation(phase, ACT_MS, draw, onActEnd, shakeRef);

  return (
    <svg viewBox={`${-VIEW} ${-VIEW} ${VIEW * 2} ${VIEW * 2}`} className="mx-auto w-full max-w-[18rem]" role="img" aria-label="가래떡을 칼로 써는 그림">
      <defs>
        <clipPath id="rope-clip">
          <rect ref={ropeClipRef} x={KNIFE_START} y={-VIEW} width={VIEW * 2} height={VIEW * 2} />
        </clipPath>
        <clipPath id="slice-clip">
          <rect ref={sliceClipRef} x={-VIEW} y={-VIEW} width={0} height={VIEW * 2} />
        </clipPath>
        <linearGradient id="rope-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#efe7d4" />
        </linearGradient>
      </defs>

      {/* 도마 */}
      <circle cx="0" cy="6" r="146" fill="#9a6b43" opacity="0.5" />
      <circle cx="0" cy="0" r="142" fill="#b88655" />
      <circle cx="0" cy="0" r="142" fill="none" stroke="#8a5d38" strokeWidth="3" />

      <g ref={shakeRef}>
        {/* 긴 가래떡 (아직 안 썬 오른쪽) */}
        <g clipPath="url(#rope-clip)">
          <rect x="-132" y="-18" width="264" height="36" rx="18" fill="url(#rope-fill)" stroke="#e0d5bb" strokeWidth="3" />
          <rect x="-120" y="-11" width="240" height="7" rx="3.5" fill="#ffffff" opacity="0.85" />
        </g>

        {/* 썬 떡 (칼이 지나간 왼쪽) — 어슷하게 썬 타원 */}
        <g clipPath="url(#slice-clip)">
          {SLICES.map((x) => (
            <ellipse key={x} cx={x} cy="0" rx="9" ry="24" fill="url(#rope-fill)" stroke="#e0d5bb" strokeWidth="2.5" transform={`rotate(-28 ${x} 0)`} />
          ))}
        </g>

        {/* 칼 */}
        <g ref={knifeRef} transform={`translate(${KNIFE_START} -26)`}>
          <rect x="-3" y="-72" width="6" height="68" rx="2" fill="#d6dbe3" stroke="#9aa3b2" strokeWidth="1.5" />
          <rect x="-6" y="-104" width="12" height="34" rx="5" fill="#7a4a33" />
        </g>
      </g>
    </svg>
  );
}
