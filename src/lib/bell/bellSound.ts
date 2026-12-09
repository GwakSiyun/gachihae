// 보신각 종소리 — 직접 칠 때는 버튼을 누른 그 순간에, 남이 칠 때는 미리 "잠금 해제"해 둔 소리로 재생.
// 브라우저(특히 아이폰)는 사용자가 누른 적 없는 소리 재생을 막는다. 한 번 눌러서 재생해 본 오디오 요소는 이후엔 코드로 다시 재생할 수 있어서,
// 첫 터치 때 몇 개를 소리 없이 한 번씩 재생해 두고(unlock) 돌려 쓴다. 소리(약 10초)가 겹쳐 울려도 되게 여러 개. 파일: public/sounds/bell.mp3 (출처는 README)
import { isMusicOn } from "../sound/bgm";

const SRC = "/sounds/bell.mp3";
const POOL_SIZE = 4;
const UNLOCK_EVENTS = ["pointerdown", "touchend", "keydown"] as const;

let pool: HTMLAudioElement[] | null = null;
let next = 0;
let installed = false;
/** 요소마다 "진짜 재생" 횟수 — 잠금 해제 중에 진짜 재생이 시작되면 해제 쪽이 멈추지 않게 */
const playTokens = new WeakMap<HTMLAudioElement, number>();

function getPool(): HTMLAudioElement[] {
  if (!pool) {
    pool = Array.from({ length: POOL_SIZE }, (): HTMLAudioElement => {
      const audio = new Audio(SRC);
      audio.preload = "auto";
      return audio;
    });
  }
  return pool;
}

/** 미리 받아 두기 (종 근처에 왔을 때) — 처음 칠 때 늦게 울리지 않게 */
export function preloadBell(): void {
  getPool().forEach((audio): void => audio.load());
}

function unlock(): void {
  for (const audio of getPool()) {
    const token = playTokens.get(audio) ?? 0;
    audio.muted = true;
    audio
      .play()
      .then((): void => {
        if ((playTokens.get(audio) ?? 0) !== token) return; // 그새 진짜로 재생됨
        audio.pause();
        audio.currentTime = 0;
        audio.muted = false;
      })
      .catch((): void => {
        audio.muted = false;
      });
  }
}

/** 첫 터치·키 입력 때 소리를 쓸 수 있게 풀어 둔다 (한 번만) */
export function installBellUnlock(): void {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const handler = (): void => {
    UNLOCK_EVENTS.forEach((e): void => window.removeEventListener(e, handler, true));
    unlock();
  };
  UNLOCK_EVENTS.forEach((e): void => window.addEventListener(e, handler, true));
}

/** volume: 0~1 (기본 0.85) — 남이 친 종은 거리에 따라 작게 */
export function playBell(volume: number = 0.85): void {
  // 음악 버튼이 꺼져 있으면 종소리도 안 냄 (모션은 그대로) — 그 버튼이 사이트 소리 전체 스위치
  if (!isMusicOn()) return;
  const all = getPool();
  const audio = all[next % all.length];
  if (!audio) return;
  next += 1;
  playTokens.set(audio, (playTokens.get(audio) ?? 0) + 1);
  audio.muted = false;
  audio.volume = Math.min(1, Math.max(0, volume));
  audio.currentTime = 0;
  // 재생이 막혀도(무음 모드·권한) 화면 동작은 그대로
  void audio.play().catch((): void => undefined);
}
