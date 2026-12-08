"use client";

// 이모트 버튼 — 인사·하트·절. 누르면 내 캐릭터가 동작하고 같은 마을 사람들에게도 보임.
// PC 는 키보드 1·2·3, 아래 안내 문구·[가까이 가면 뜨는 버튼] 바로 위에 가로로.
// 폰(터치)은 왼쪽 아래가 조이스틱이라 가로로 놓으면 겹침 → 오른쪽 가장자리에 세로로 쌓고, 안내 문구는 그 위로(ProximityActions).
import { useEffect } from "react";
import { EMOTES, type EmoteId } from "@/lib/emotes/emotes";
import { triggerEmote } from "@/lib/emotes/emoteState";

const KEY_TO_EMOTE: Record<string, EmoteId> = { Digit1: "wave", Digit2: "heart", Digit3: "bow" };

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
}

export default function EmoteBar(): React.ReactNode {
  useEffect((): (() => void) => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      const id = KEY_TO_EMOTE[e.code];
      if (id) triggerEmote(id);
    };
    window.addEventListener("keydown", onKey);
    return (): void => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[calc(max(env(safe-area-inset-bottom),1.25rem)+4.75rem)] flex flex-wrap justify-center gap-2 px-3 pointer-coarse:flex-col pointer-coarse:flex-nowrap pointer-coarse:items-end pointer-coarse:px-5">
      {EMOTES.map((e, i) => (
        <button
          key={e.id}
          type="button"
          title={`${e.label} (${i + 1})`}
          onClick={(): void => {
            triggerEmote(e.id);
          }}
          className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-black/30 px-3.5 py-2 text-sm font-semibold text-ink ring-1 ring-white/15 backdrop-blur transition hover:bg-black/45 active:scale-95"
        >
          <span className="text-lg leading-none">{e.icon}</span>
          {e.label}
        </button>
      ))}
    </div>
  );
}
