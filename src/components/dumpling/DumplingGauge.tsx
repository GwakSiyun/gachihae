"use client";

// 만두 게임 게이지 — 막대 위를 표시가 왔다 갔다, 금빛 구간 안에서 [버튼](또는 스페이스)을 누르면 성공.
// 표시 위치는 매 프레임 바뀌므로 state 가 아니라 ref 로 직접 움직이고, 누른 순간의 위치로만 판정한다.
import { useEffect, useRef } from "react";
import { gaugePosition, judgeGauge, type GaugeZone } from "@/lib/dumpling/gauge";

interface DumplingGaugeProps {
  zone: GaugeZone;
  /** 표시가 한 번 왕복하는 시간 (ms) — 짧을수록 어려움 */
  periodMs: number;
  /** 연출 중엔 멈추고 못 누름 */
  disabled: boolean;
  buttonLabel: string;
  /** 눌렀을 때 금빛 구간 안이면 true */
  onPress: (hit: boolean) => void;
}

export default function DumplingGauge({ zone, periodMs, disabled, buttonLabel, onPress }: DumplingGaugeProps): React.ReactNode {
  const markerRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<number>(0);
  const positionRef = useRef<number>(0);
  const onPressRef = useRef(onPress);

  useEffect((): void => {
    onPressRef.current = onPress;
  }, [onPress]);

  // 표시 움직이기 — 구간이 바뀌거나 다시 눌러도 되는 상태가 되면 처음(왼쪽 끝)부터 다시
  useEffect((): (() => void) | void => {
    if (disabled) return;
    startRef.current = performance.now();
    let frame = 0;
    const tick = (now: number): void => {
      const p = gaugePosition(now - startRef.current, periodMs);
      positionRef.current = p;
      if (markerRef.current) markerRef.current.style.left = `${p * 100}%`;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return (): void => cancelAnimationFrame(frame);
  }, [disabled, zone, periodMs]);

  const press = (): void => {
    if (disabled) return;
    onPressRef.current(judgeGauge(positionRef.current, zone));
  };

  // 스페이스로도 누르기 (PC)
  useEffect((): (() => void) => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.code !== "Space" || e.repeat) return;
      e.preventDefault();
      press();
    };
    window.addEventListener("keydown", onKey);
    return (): void => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="space-y-4">
      <div className="relative h-7 w-full rounded-full bg-white/10 ring-1 ring-white/15">
        {/* 금빛 구간 */}
        <div
          className="absolute inset-y-0 rounded-full bg-[#f0b35a]/80"
          style={{ left: `${(zone.center - zone.half) * 100}%`, width: `${zone.half * 2 * 100}%` }}
        />
        {/* 움직이는 표시 */}
        <div ref={markerRef} className="absolute -top-1 bottom-[-4px] w-1.5 -translate-x-1/2 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={press}
        className="w-full rounded-xl bg-[#f0b35a] py-3.5 text-base font-bold text-[#2a1a06] transition active:scale-[0.98] disabled:opacity-50"
      >
        {buttonLabel}
      </button>
    </div>
  );
}
