// 보신각 종소리 — 버튼을 누른 그 순간에 재생 (아이폰은 사용자가 누른 순간에만 소리를 낼 수 있음).
// 소리(약 10초)가 2초 쿨타임마다 겹쳐 울려도 되게 매번 새로 재생. 파일: public/sounds/bell.mp3 (출처는 README)
import { isMusicOn } from "../sound/bgm";

const SRC = "/sounds/bell.mp3";
let preloaded: HTMLAudioElement | null = null;

/** 미리 받아 두기 (종 근처에 왔을 때) — 처음 칠 때 늦게 울리지 않게 */
export function preloadBell(): void {
  if (preloaded) return;
  preloaded = new Audio(SRC);
  preloaded.preload = "auto";
  preloaded.load();
}

/** volume: 0~1 (기본 0.85) — 남이 친 종은 거리에 따라 작게 */
export function playBell(volume: number = 0.85): void {
  // 음악 버튼이 꺼져 있으면 종소리도 안 냄 (모션은 그대로) — 그 버튼이 사이트 소리 전체 스위치
  if (!isMusicOn()) return;
  const audio = new Audio(SRC);
  audio.volume = Math.min(1, Math.max(0, volume));
  // 재생이 막혀도(무음 모드·권한) 화면 동작은 그대로
  void audio.play().catch((): void => undefined);
}
