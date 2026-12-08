// 요리 단계 그림 공통 움직임 — ready(처음 모습) / acting(성공 연출 0→1) / done(끝 모습) / miss(실패 때 흔들림).
// draw(p): p = 0(처음) ~ 1(끝) 사이 한 장면을 SVG ref 로 직접 그리는 함수. 값은 매 프레임 바뀌므로 state 가 아니라 ref 를 고친다.
import { useEffect, useRef, type RefObject } from "react";
import type { StepPhase } from "@/lib/cooking/steps";

export function useStageAnimation(
  phase: StepPhase,
  durationMs: number,
  draw: (p: number) => void,
  onEnd: () => void,
  shakeRef: RefObject<SVGGElement | null>,
): void {
  const drawRef = useRef(draw);
  const onEndRef = useRef(onEnd);
  useEffect((): void => {
    drawRef.current = draw;
    onEndRef.current = onEnd;
  });

  useEffect((): (() => void) | void => {
    if (phase === "ready") drawRef.current(0);
    if (phase === "done") drawRef.current(1);
    if (phase === "miss") {
      const anim = shakeRef.current?.animate(
        [{ transform: "translateX(0)" }, { transform: "translateX(-8px)" }, { transform: "translateX(8px)" }, { transform: "translateX(-4px)" }, { transform: "translateX(0)" }],
        { duration: 380 },
      );
      return (): void => anim?.cancel();
    }
    if (phase !== "acting") return;
    const t0 = performance.now();
    let frame = 0;
    const tick = (now: number): void => {
      const p = Math.min(1, (now - t0) / durationMs);
      drawRef.current(p);
      if (p < 1) frame = requestAnimationFrame(tick);
      else onEndRef.current();
    };
    frame = requestAnimationFrame(tick);
    return (): void => cancelAnimationFrame(frame);
  }, [phase, durationMs, shakeRef]);
}
