// 보신각 종소리 — Web Audio 로 재생. 파일: public/sounds/bell.mp3 (출처는 README)
// 브라우저(특히 아이폰)는 사용자가 누르기 전엔 소리를 막는다. 오디오 장치(AudioContext)를 터치 때 한 번 켜 두면
// 그다음부터는 남이 친 종처럼 내가 누르지 않은 순간에도 낼 수 있고, 여러 번 겹쳐 울리고, 아이폰에서도 음량 조절이 된다.
// (<audio> 태그는 요소마다 따로 풀어야 해서 어떤 때는 나고 어떤 때는 안 났다)
import { isMusicOn } from "../sound/bgm";

const SRC = "/sounds/bell.mp3";
// 터치는 손을 뗄 때(pointerup·touchend·click)부터 "사용자가 눌렀다"로 쳐 준다
const UNLOCK_EVENTS = ["pointerup", "touchend", "click", "keydown"] as const;
/** 오디오 장치가 이보다 늦게 켜지면 그 종소리는 버림 — 밀린 소리가 한꺼번에 울리지 않게 */
const LATE_MS = 1500;

let context: AudioContext | null = null;
let buffer: Promise<AudioBuffer | null> | null = null;
let installed = false;

function getContext(): AudioContext {
  if (!context) {
    context = new AudioContext();
    // 아이폰 무음 스위치가 켜져 있어도 배경음악처럼 들리게 (지원하는 브라우저만)
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession) nav.audioSession.type = "playback";
  }
  return context;
}

function loadBuffer(): Promise<AudioBuffer | null> {
  if (!buffer) {
    buffer = fetch(SRC)
      .then((res): Promise<ArrayBuffer> => (res.ok ? res.arrayBuffer() : Promise.reject(new Error("bell"))))
      .then((data): Promise<AudioBuffer> => getContext().decodeAudioData(data))
      .catch((): null => {
        buffer = null; // 다음에 다시 받아 봄
        return null;
      });
  }
  return buffer;
}

/** 미리 받아 두기 (종 근처에 왔을 때) — 처음 칠 때 늦게 울리지 않게 */
export function preloadBell(): void {
  void loadBuffer();
}

/**
 * 터치·키 입력 때마다 오디오 장치가 꺼져 있으면 켠다.
 * 한 번만 하지 않는 이유: 폰은 다른 앱에 갔다 오면 장치를 다시 끈다.
 */
export function installBellUnlock(): void {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const handler = (): void => {
    const ctx = getContext();
    if (ctx.state !== "running") void ctx.resume().catch((): void => undefined);
    void loadBuffer();
  };
  UNLOCK_EVENTS.forEach((e): void => window.addEventListener(e, handler, true));
}

/** volume: 0~1 (기본 0.85) — 남이 친 종은 거리에 따라 작게 */
export function playBell(volume: number = 0.85): void {
  // 음악 버튼이 꺼져 있으면 종소리도 안 냄 (모션은 그대로) — 그 버튼이 사이트 소리 전체 스위치
  if (!isMusicOn()) return;
  const ctx = getContext();
  const askedAt = Date.now();
  const ready = ctx.state === "running" ? Promise.resolve() : ctx.resume();
  void Promise.all([loadBuffer(), ready])
    .then(([data]): void => {
      if (!data || ctx.state !== "running" || Date.now() - askedAt > LATE_MS) return;
      const source = ctx.createBufferSource();
      source.buffer = data;
      const gain = ctx.createGain();
      gain.gain.value = Math.min(1, Math.max(0, volume));
      source.connect(gain).connect(ctx.destination);
      source.start();
    })
    // 재생이 막혀도 화면 동작은 그대로
    .catch((): void => undefined);
}
