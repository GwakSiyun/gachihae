// 배경음악 — 차분한 피아노 (public/sounds/bgm.mp3, 출처는 README). 끝나면 처음부터 반복.
// 브라우저는 사용자가 한 번 누르기 전엔 소리를 막아서, 첫 터치·클릭·키 입력 순간에 시작한다.
// 끄면 이 브라우저에 기억 (다음에 와도 꺼진 채로). 다른 탭으로 가면 멈췄다 돌아오면 다시.
const SRC = "/sounds/bgm.mp3";
const VOLUME = 0.35; // 종소리(0.85)보다 작게
export const MUSIC_KEY = "gachihae:music";

/** 저장값 → 켜짐 여부 (기본은 켜짐, "off" 일 때만 꺼짐) */
export function parseMusicPref(raw: string | null): boolean {
  return raw !== "off";
}

let audio: HTMLAudioElement | null = null;
let enabled = true;
let started = false;
const listeners = new Set<(on: boolean) => void>();

function ensureAudio(): HTMLAudioElement {
  if (!audio) {
    audio = new Audio(SRC);
    audio.loop = true;
    audio.volume = VOLUME;
    audio.preload = "auto";
  }
  return audio;
}

function play(): void {
  if (!enabled || document.hidden) return;
  void ensureAudio()
    .play()
    .then((): void => {
      started = true;
    })
    .catch((): void => undefined); // 막히면 다음 터치 때 다시
}

export function isMusicOn(): boolean {
  return enabled;
}

export function onMusicChange(handler: () => void): () => void {
  listeners.add(handler);
  return (): void => {
    listeners.delete(handler);
  };
}

export function setMusic(on: boolean): void {
  enabled = on;
  try {
    window.localStorage.setItem(MUSIC_KEY, on ? "on" : "off");
  } catch {
    // 저장 못 해도 이번 화면에선 그대로
  }
  if (on) play();
  else audio?.pause();
  listeners.forEach((l) => l(on));
}

/** 한 번만 — 저장된 설정 읽고, 첫 사용자 입력에 시작, 탭 전환 때 멈춤/재개 */
let installed = false;
export function installMusic(): void {
  if (installed) return;
  installed = true;
  try {
    enabled = parseMusicPref(window.localStorage.getItem(MUSIC_KEY));
  } catch {
    enabled = true;
  }
  listeners.forEach((l) => l(enabled));
  const firstGesture = (): void => {
    if (!started) play();
  };
  for (const type of ["pointerdown", "keydown"] as const) window.addEventListener(type, firstGesture, { passive: true });
  document.addEventListener("visibilitychange", (): void => {
    if (document.hidden) audio?.pause();
    else if (started) play();
  });
}
