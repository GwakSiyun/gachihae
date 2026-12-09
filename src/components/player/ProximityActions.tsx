"use client";

// 가까이 가면 뜨는 버튼 — 소원등 광장 → [소원 날리기] · 강가 팻말 → [소원 띄우기] · 보신각 종 앞 → [종 치기] · 부적 상점 앞 → [부적 받기] · 포장마차 앞 → [만들기].
// 어디에도 가까이 있지 않으면 작은 안내 ("어디로 가야 하는지" 처음 온 사람도 알게).
// 폰: 왼쪽 아래 조이스틱과 겹치지 않게 오른쪽 아래(오른손 엄지) / PC: 아래 가운데.
// [종 치기]: 누른 순간 종소리(아이폰은 누른 순간에만 소리 가능) + 3D 종에 알림, 2초 쿨타임 동안 남은 초 표시.
import { useEffect, useState } from "react";
import { BELL_COOLDOWN_SECONDS, cooldownLeft, emitBellStrike, sendBellStrike } from "@/lib/bell/bellStrike";
import { playBell, preloadBell } from "@/lib/bell/bellSound";
import { emitCharmOpen } from "@/lib/charms/charmEvents";
import { emitCookingOpen } from "@/lib/cooking/cookingEvents";
import { onZone, type ZoneId } from "@/lib/player/zones";
import { emitComposerOpen } from "@/lib/wishes/wishEvents";

const WISH_ACTIONS: Record<"deck" | "river", { label: string; place: "sky" | "river"; className: string }> = {
  deck: { label: "소원 날리기", place: "sky", className: "bg-[#ff9d4d] text-[#2a1606] shadow-[0_6px_24px_rgba(255,157,77,0.45)]" },
  river: { label: "소원 띄우기", place: "river", className: "bg-[#7cc7e8] text-[#06222e] shadow-[0_6px_24px_rgba(124,199,232,0.45)]" },
};

const buttonBase = "pointer-events-auto rounded-full px-7 py-3.5 text-base font-bold transition active:scale-95";

function BellButton(): React.ReactNode {
  const [lastStrike, setLastStrike] = useState<number | null>(null);
  const [left, setLeft] = useState<number>(0);

  useEffect((): void => preloadBell(), []);
  useEffect((): (() => void) | void => {
    if (lastStrike === null) return;
    const id = window.setInterval((): void => {
      const l = cooldownLeft(lastStrike, Date.now());
      setLeft(l);
      if (l <= 0) window.clearInterval(id);
    }, 100);
    return (): void => window.clearInterval(id);
  }, [lastStrike]);

  const strike = (): void => {
    const now = Date.now();
    if (cooldownLeft(lastStrike, now) > 0) return;
    playBell();
    emitBellStrike();
    sendBellStrike();
    setLastStrike(now);
    setLeft(BELL_COOLDOWN_SECONDS);
  };
  const waiting = left > 0;
  return (
    <button
      type="button"
      onClick={strike}
      disabled={waiting}
      className={`${buttonBase} bg-[#e0b04a] text-[#2a1d06] shadow-[0_6px_24px_rgba(224,176,74,0.45)] disabled:opacity-60`}
    >
      {waiting ? `종 울리는 중… ${Math.ceil(left)}` : "종 치기"}
    </button>
  );
}

export default function ProximityActions(): React.ReactNode {
  const [zone, setZone] = useState<ZoneId | null>(null);
  useEffect((): (() => void) => onZone(setZone), []);

  const wish = zone === "deck" || zone === "river" ? WISH_ACTIONS[zone] : null;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] pointer-coarse:justify-end">
      {zone === "bell" ? (
        <BellButton />
      ) : zone === "food" ? (
        <button type="button" onClick={emitCookingOpen} className={`${buttonBase} bg-[#f0b35a] text-[#2a1a06] shadow-[0_6px_24px_rgba(240,179,90,0.45)]`}>
          만들기
        </button>
      ) : zone === "charm" ? (
        <button
          type="button"
          onClick={emitCharmOpen}
          className={`${buttonBase} bg-[#f0b35a] text-[#2a1a06] shadow-[0_6px_24px_rgba(240,179,90,0.45)]`}
        >
          부적 받기
        </button>
      ) : wish ? (
        <button type="button" onClick={(): void => emitComposerOpen(wish.place)} className={`${buttonBase} ${wish.className}`}>
          {wish.label}
        </button>
      ) : (
        <p className="rounded-full bg-black/30 px-4 py-2 text-xs text-sub ring-1 ring-white/10 backdrop-blur pointer-coarse:mb-[12.75rem] pointer-coarse:max-w-[11rem] pointer-coarse:text-center">
          소원등 광장·강가·광장 양옆 가게로 가 보세요
        </p>
      )}
    </div>
  );
}
