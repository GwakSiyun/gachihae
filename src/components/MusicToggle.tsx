"use client";

// 소리 켜기·끄기(배경음악 + 종소리) — 오른쪽 위 [의견 보내기] 아래 음표 버튼. 처음 터치·클릭 때 음악이 시작됨 (lib/sound/bgm)
import { useEffect, useSyncExternalStore } from "react";
import { installBellUnlock } from "@/lib/bell/bellSound";
import { installMusic, isMusicOn, onMusicChange, setMusic } from "@/lib/sound/bgm";

export default function MusicToggle(): React.ReactNode {
  // 켜짐 여부는 음악 모듈 값을 그대로 구독 (서버 렌더 땐 켜짐으로)
  const on = useSyncExternalStore(onMusicChange, isMusicOn, (): boolean => true);
  useEffect((): void => {
    installMusic();
    installBellUnlock();
  }, []);

  return (
    <div className="pointer-events-none absolute right-0 top-[calc(max(env(safe-area-inset-top),0.9rem)+2.6rem)] pr-[max(env(safe-area-inset-right),1rem)]">
      <button
        type="button"
        onClick={(): void => setMusic(!on)}
        aria-pressed={on}
        aria-label={on ? "소리 끄기" : "소리 켜기"}
        className="pointer-events-auto grid size-9 place-items-center rounded-full bg-black/30 text-ink ring-1 ring-white/15 backdrop-blur transition hover:bg-black/45"
      >
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <path d="M9 18V6l10-2v12" />
          <circle cx="6.5" cy="18" r="2.5" fill="currentColor" stroke="none" />
          <circle cx="16.5" cy="16" r="2.5" fill="currentColor" stroke="none" />
          {!on && <path d="M3 3l18 18" className="text-[#ffb3a8]" stroke="currentColor" />}
        </svg>
      </button>
    </div>
  );
}
