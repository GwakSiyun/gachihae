"use client";

// 포장마차 앞 [만들기]가 여는 창 — ① 무엇을 만들까요(만두 · 떡국) → ② 미니 게임.
// 창을 닫으면 게임은 처음 상태로 사라진다. 끝 화면 [먹기]를 누르면 창이 닫히고 마을의 캐릭터가 먹는다.
import { useEffect, useState } from "react";
import { emitCookingEat, onCookingOpen } from "@/lib/cooking/cookingEvents";
import type { RecipeId } from "@/lib/cooking/steps";
import CookingGame from "./CookingGame";

const MENU: readonly { id: RecipeId; label: string; icon: string }[] = [
  { id: "mandu", label: "만두", icon: "🥟" },
  { id: "tteokguk", label: "떡국", icon: "🍲" },
];

export default function CookingModal(): React.ReactNode {
  const [open, setOpen] = useState<boolean>(false);
  const [recipe, setRecipe] = useState<RecipeId | null>(null);

  useEffect(
    (): (() => void) =>
      onCookingOpen((): void => {
        setRecipe(null);
        setOpen(true);
      }),
    [],
  );

  if (!open) return null;
  const close = (): void => setOpen(false);
  const eat = (): void => {
    setOpen(false);
    if (recipe) emitCookingEat(recipe);
  };

  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/45 px-4" onClick={close}>
      <div role="dialog" aria-modal="true" aria-label="요리" onClick={(e): void => e.stopPropagation()} className="relative max-h-[94dvh] w-full max-w-sm overflow-y-auto">
        <button
          type="button"
          aria-label="닫기"
          onClick={close}
          className="absolute right-2 top-2 z-10 grid size-8 place-items-center rounded-full bg-black/40 text-lg text-sub hover:bg-black/60"
        >
          ×
        </button>
        {recipe ? (
          <CookingGame key={recipe} recipe={recipe} onEat={eat} />
        ) : (
          <div className="space-y-4 rounded-3xl bg-[#1c1a33]/95 px-5 py-5 text-ink shadow-2xl ring-1 ring-white/10">
            <h2 className="pr-8 text-lg font-bold">무엇을 만들까요?</h2>
            <div className="grid grid-cols-2 gap-2.5">
              {MENU.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={(): void => setRecipe(m.id)}
                  className="flex flex-col items-center gap-1 rounded-2xl bg-white/5 py-6 ring-1 ring-white/15 transition hover:bg-white/10 active:scale-95"
                >
                  <span className="text-4xl">{m.icon}</span>
                  <span className="text-base font-bold">{m.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
