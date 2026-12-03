"use client";

// 가까이 가면 뜨는 버튼 — 소원등 광장 → [소원 날리기] · 강가 팻말 → [소원 띄우기].
// 어디에도 가까이 있지 않으면 작은 안내 ("어디로 가야 하는지" 처음 온 사람도 알게).
// 폰: 왼쪽 아래 조이스틱과 겹치지 않게 오른쪽 아래(오른손 엄지) / PC: 아래 가운데.
import { useEffect, useState } from "react";
import { onZone, type ZoneId } from "@/lib/player/zones";
import { emitComposerOpen } from "@/lib/wishes/wishEvents";

const ACTIONS: Record<ZoneId, { label: string; place: "sky" | "river"; className: string }> = {
  deck: { label: "소원 날리기", place: "sky", className: "bg-[#ff9d4d] text-[#2a1606] shadow-[0_6px_24px_rgba(255,157,77,0.45)]" },
  river: { label: "소원 띄우기", place: "river", className: "bg-[#7cc7e8] text-[#06222e] shadow-[0_6px_24px_rgba(124,199,232,0.45)]" },
};

export default function ProximityActions(): React.ReactNode {
  const [zone, setZone] = useState<ZoneId | null>(null);
  useEffect((): (() => void) => onZone(setZone), []);

  const action = zone ? ACTIONS[zone] : null;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] pointer-coarse:justify-end">
      {action ? (
        <button
          type="button"
          onClick={(): void => emitComposerOpen(action.place)}
          className={`pointer-events-auto rounded-full px-7 py-3.5 text-base font-bold transition active:scale-95 ${action.className}`}
        >
          {action.label}
        </button>
      ) : (
        <p className="rounded-full bg-black/30 px-4 py-2 text-xs text-sub ring-1 ring-white/10 backdrop-blur pointer-coarse:mb-36 pointer-coarse:max-w-[11rem] pointer-coarse:text-center">
          소원등 광장이나 강가 팻말로 가 보세요
        </p>
      )}
    </div>
  );
}
