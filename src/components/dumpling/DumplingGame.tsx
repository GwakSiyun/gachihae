"use client";

// 만두 만들기 미니 게임 — 지금은 1단계(피 밀기)만. 게이지를 맞추면 밀대가 지나가며 예쁜 만두피가 되고,
// 못 맞추면 다시 한다(그때마다 금빛 구간 자리가 바뀜). 2단계(소 넣기)·3단계(접기)는 다음 PR.
import { useEffect, useRef, useState } from "react";
import { randomZone, type GaugeZone } from "@/lib/dumpling/gauge";
import DoughStage, { type DoughPhase } from "./DoughStage";
import DumplingGauge from "./DumplingGauge";

const ZONE_HALF = 0.1;
const PERIOD_MS = 3100;
const MISS_PAUSE_MS = 600;

export default function DumplingGame(): React.ReactNode {
  const [phase, setPhase] = useState<DoughPhase>("ready");
  const [zone, setZone] = useState<GaugeZone>({ center: 0.62, half: ZONE_HALF }); // 첫 구간은 고정(서버 미리 그리기에선 난수 못 씀), 다시 할 때부터 랜덤
  const [message, setMessage] = useState<string>("금빛 구간에서 눌러 보세요!");
  const timer = useRef<number | null>(null);

  useEffect((): (() => void) => (): void => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  const press = (hit: boolean): void => {
    if (hit) {
      setMessage("쓱~ 밀어요!");
      setPhase("rolling");
      return;
    }
    setMessage("앗, 아까워요! 다시 해 봐요");
    setPhase("miss");
    timer.current = window.setTimeout((): void => {
      setZone(randomZone(Math.random, ZONE_HALF));
      setPhase("ready");
    }, MISS_PAUSE_MS);
  };

  const again = (): void => {
    setZone(randomZone(Math.random, ZONE_HALF));
    setMessage("금빛 구간에서 눌러 보세요!");
    setPhase("ready");
  };

  return (
    <div className="w-full max-w-sm space-y-4 rounded-3xl bg-[#1c1a33]/95 px-5 py-5 text-ink shadow-2xl ring-1 ring-white/10">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-bold">만두피 밀기</h2>
        <span className="text-xs text-sub">1 / 3</span>
      </div>

      <DoughStage phase={phase} onRollEnd={(): void => {
        setMessage("예쁜 만두피가 됐어요!");
        setPhase("done");
      }} />

      <p role="status" className="min-h-5 text-center text-sm text-sub">
        {message}
      </p>

      {phase === "done" ? (
        <div className="grid grid-cols-2 gap-2 text-sm font-bold">
          <button type="button" disabled className="rounded-xl bg-[#f0b35a] py-3 text-[#2a1a06] opacity-50">
            소 넣기 (준비 중)
          </button>
          <button type="button" onClick={again} className="rounded-xl bg-white/10 py-3 ring-1 ring-white/15 transition active:scale-95">
            다시 해 보기
          </button>
        </div>
      ) : (
        <DumplingGauge zone={zone} periodMs={PERIOD_MS} disabled={phase !== "ready"} buttonLabel="밀기!" onPress={press} />
      )}
    </div>
  );
}
