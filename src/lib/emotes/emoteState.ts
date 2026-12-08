// 내 이모트 — 버튼·키보드가 triggerEmote 를 부르면 내 캐릭터가 동작하고(selfEmote 신호), 연결돼 있으면 다른 사람에게도 보냄.
// 신호는 매 프레임 3D 가 읽으므로 React 상태가 아니라 공유 객체.
import { emoteCoolingDown, type EmoteId, type EmoteSignal } from "./emotes";

export const selfEmote: { current: EmoteSignal | null } = { current: null };

let counter = 0;
let lastAt: number | null = null;
let sender: ((id: EmoteId) => void) | null = null;

/** 실시간 연결이 켜지면 보내는 함수를 등록, 끊기면 null */
export function setEmoteSender(fn: ((id: EmoteId) => void) | null): void {
  sender = fn;
}

/** 이모트 실행. 쿨타임 중이면 false */
export function triggerEmote(id: EmoteId, now: number = Date.now()): boolean {
  if (emoteCoolingDown(lastAt, now)) return false;
  lastAt = now;
  counter += 1;
  selfEmote.current = { id, key: counter };
  sender?.(id);
  return true;
}
