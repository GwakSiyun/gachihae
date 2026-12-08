"use client";

// 만두 만들기 미니 게임 — 1단계 피 밀기 → 2단계 소 넣기 (3단계 접기는 다음 PR).
// 단계마다 게이지를 맞추면 연출이 나오고, 못 맞추면 다시 한다(그때마다 금빛 구간 자리가 바뀜).
import { useEffect, useRef, useState } from "react";
import { randomZone, type GaugeZone } from "@/lib/dumpling/gauge";
import { STEPS, nextStep, type StepId, type StepPhase } from "@/lib/dumpling/steps";
import DoughStage from "./DoughStage";
import DumplingGauge from "./DumplingGauge";
import FillingStage from "./FillingStage";

const ZONE_HALF = 0.1;
const PERIOD_MS = 3100;
const MISS_PAUSE_MS = 600;
const NEXT_STEP_PAUSE_MS = 800;
const FIRST_MESSAGE = "금빛 구간에서 눌러 보세요!";

export default function DumplingGame(): React.ReactNode {
  const [stepId, setStepId] = useState<StepId>("dough");
  const [phase, setPhase] = useState<StepPhase>("ready");
  const [zone, setZone] = useState<GaugeZone>({ center: 0.62, half: ZONE_HALF }); // 첫 구간은 고정(서버 미리 그리기에선 난수 못 씀), 다시 할 때부터 랜덤
  const [message, setMessage] = useState<string>(FIRST_MESSAGE);
  const timer = useRef<number | null>(null);

  const step = STEPS.find((s) => s.id === stepId) ?? STEPS[0];
  const following = nextStep(stepId);

  useEffect((): (() => void) => (): void => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  if (!step) return null;

  const press = (hit: boolean): void => {
    if (hit) {
      setMessage(step.actMessage);
      setPhase("acting");
      return;
    }
    setMessage("앗, 아까워요! 다시 해 봐요");
    setPhase("miss");
    timer.current = window.setTimeout((): void => {
      setZone(randomZone(Math.random, ZONE_HALF));
      setPhase("ready");
    }, MISS_PAUSE_MS);
  };

  const restart = (id: StepId): void => {
    setStepId(id);
    setZone(randomZone(Math.random, ZONE_HALF));
    setMessage(FIRST_MESSAGE);
    setPhase("ready");
  };

  // 단계가 끝나면 잠깐 완성 모습을 보여 주고 버튼 없이 바로 다음 단계로 (마지막 단계만 끝 화면)
  const finished = (): void => {
    setMessage(step.doneMessage);
    setPhase("done");
    if (following) timer.current = window.setTimeout((): void => restart(following.id), NEXT_STEP_PAUSE_MS);
  };

  return (
    <div className="w-full max-w-sm space-y-4 rounded-3xl bg-[#1c1a33]/95 px-5 py-5 text-ink shadow-2xl ring-1 ring-white/10">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-bold">{step.title}</h2>
        <span className="text-xs text-sub">{STEPS.indexOf(step) + 1} / 3</span>
      </div>

      {stepId === "dough" ? <DoughStage phase={phase} onRollEnd={finished} /> : <FillingStage phase={phase} onActEnd={finished} />}

      <p role="status" className="min-h-5 text-center text-sm text-sub">
        {message}
      </p>

      {phase === "done" && !following ? (
        <div className="grid grid-cols-2 gap-2 text-sm font-bold">
          <button type="button" disabled className="rounded-xl bg-[#f0b35a] py-3 text-[#2a1a06] opacity-50">
            접기 (준비 중)
          </button>
          <button type="button" onClick={(): void => restart("dough")} className="rounded-xl bg-white/10 py-3 ring-1 ring-white/15 transition active:scale-95">
            처음부터 다시
          </button>
        </div>
      ) : phase === "done" ? null : (
        <DumplingGauge zone={zone} periodMs={PERIOD_MS} disabled={phase !== "ready"} buttonLabel={step.button} onPress={press} />
      )}
    </div>
  );
}
