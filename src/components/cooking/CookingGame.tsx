"use client";

// 요리 미니 게임 — 만두(피 밀기 → 소 넣기 → 접기 → 찌기) · 떡국(떡 썰기 → 국물 우리기 → 재료 준비 → 담기).
// 단계마다 게이지를 맞추면 연출이 나오고, 못 맞추면 다시 한다(그때마다 금빛 구간 자리가 바뀜).
import { useEffect, useRef, useState } from "react";
import { randomZone, type GaugeZone } from "@/lib/cooking/gauge";
import { RECIPES, nextStep, type RecipeId, type StepId, type StepPhase } from "@/lib/cooking/steps";
import DoughStage from "../dumpling/DoughStage";
import CookingGauge from "./CookingGauge";
import FillingStage from "../dumpling/FillingStage";
import FoldingStage from "../dumpling/FoldingStage";
import SteamingStage from "../dumpling/SteamingStage";
import BrothStage from "../tteokguk/BrothStage";
import ServingStage from "../tteokguk/ServingStage";
import SlicingStage from "../tteokguk/SlicingStage";
import ToppingsStage from "../tteokguk/ToppingsStage";

const ZONE_HALF = 0.1;
const PERIOD_MS = 3100;
const MISS_PAUSE_MS = 600;
const FIRST_MESSAGE = "금빛 구간에서 눌러 보세요!";

interface CookingGameProps {
  recipe: RecipeId;
  /** 끝 화면 [먹기]를 눌렀을 때 — 마을에 붙이면 캐릭터 먹는 동작을 여기에 연결 (지금 미리보기에선 연결 없음) */
  onEat?: () => void;
}

export default function CookingGame({ recipe, onEat }: CookingGameProps): React.ReactNode {
  const [stepId, setStepId] = useState<StepId>(RECIPES[recipe][0]?.id ?? "dough");
  const [phase, setPhase] = useState<StepPhase>("ready");
  const [zone, setZone] = useState<GaugeZone>({ center: 0.62, half: ZONE_HALF }); // 첫 구간은 고정(서버 미리 그리기에선 난수 못 씀), 다시 할 때부터 랜덤
  const [message, setMessage] = useState<string>(FIRST_MESSAGE);
  const timer = useRef<number | null>(null);

  const steps = RECIPES[recipe];
  const step = steps.find((s) => s.id === stepId) ?? steps[0];
  const following = nextStep(recipe, stepId);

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

  // 연출이 끝나면 멈추지 않고 바로 다음 단계로 (마지막 단계만 끝 화면)
  const finished = (): void => {
    if (following) {
      restart(following.id);
      return;
    }
    setMessage(step.doneMessage);
    setPhase("done");
  };

  return (
    <div className="w-full max-w-sm space-y-4 rounded-3xl bg-[#1c1a33]/95 px-5 py-5 text-ink shadow-2xl ring-1 ring-white/10">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-bold">{step.title}</h2>
        <span className="text-xs text-sub">{steps.indexOf(step) + 1} / {steps.length}</span>
      </div>

      {stepId === "dough" && <DoughStage phase={phase} onRollEnd={finished} />}
      {stepId === "filling" && <FillingStage phase={phase} onActEnd={finished} />}
      {stepId === "folding" && <FoldingStage phase={phase} onActEnd={finished} />}
      {stepId === "steaming" && <SteamingStage phase={phase} onActEnd={finished} />}
      {stepId === "slicing" && <SlicingStage phase={phase} onActEnd={finished} />}
      {stepId === "broth" && <BrothStage phase={phase} onActEnd={finished} />}
      {stepId === "toppings" && <ToppingsStage phase={phase} onActEnd={finished} />}
      {stepId === "serving" && <ServingStage phase={phase} onActEnd={finished} />}

      <p role="status" className="min-h-5 text-center text-sm text-sub">
        {message}
      </p>

      {/* 게이지 자리는 늘 같은 높이 — 끝 화면 버튼과 바뀌어도 위 그림이 위아래로 안 움직이게 */}
      <div className="flex min-h-24 flex-col justify-end">
        {phase === "done" ? (
          <div className="grid grid-cols-2 gap-2 text-base font-bold">
            <button
              type="button"
              onClick={(): void => {
                // ⚠️ 캐릭터 먹는 동작은 아직 마을에 연결 전 — 지금은 문구만 바뀜
                setMessage("냠냠! 맛있어요");
                onEat?.();
              }}
              className="rounded-xl bg-[#f0b35a] py-3.5 text-[#2a1a06] transition active:scale-95"
            >
              먹기
            </button>
            <button type="button" onClick={(): void => restart(steps[0]?.id ?? "dough")} className="rounded-xl bg-white/10 py-3.5 ring-1 ring-white/15 transition active:scale-95">
              처음부터 다시
            </button>
          </div>
        ) : (
          <CookingGauge zone={zone} periodMs={PERIOD_MS} disabled={phase !== "ready"} buttonLabel={step.button} onPress={press} />
        )}
      </div>
    </div>
  );
}
