// 온보딩에서 정한 내 캐릭터 — 성별·닉네임·한복 색. 이 브라우저(localStorage)에 저장해 다음에 오면 온보딩을 건너뜀.
// 닉네임은 소원 보낼 때 같이 가고 서버가 금지어·길이를 다시 검사한다. 저장값이 깨져 있으면 없는 것으로(온보딩 다시).
import { useSyncExternalStore } from "react";
import { hanbokColorById, isGender, type Gender } from "../../components/scene/character/characterLook";

export interface PlayerProfile {
  gender: Gender;
  nickname: string;
  colorId: string;
}

export const PROFILE_KEY = "gachihae:profile";
export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 10;

export function parseProfile(raw: string | null): PlayerProfile | null {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null) return null;
    const o = v as Record<string, unknown>;
    const nickname = typeof o.nickname === "string" ? o.nickname.trim() : "";
    if (!isGender(o.gender) || nickname.length < NICKNAME_MIN || nickname.length > NICKNAME_MAX) return null;
    return { gender: o.gender, nickname, colorId: hanbokColorById(typeof o.colorId === "string" ? o.colorId : "").id };
  } catch {
    return null;
  }
}

const listeners = new Set<() => void>();
const SSR = "\u0000ssr"; // 서버 렌더 땐 "아직 모름" (온보딩을 서버에서 그리지 않게)

function readRaw(): string {
  try {
    return window.localStorage.getItem(PROFILE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // 저장 못 하면(사생활 보호 모드) 이번 방문만 — 다음엔 온보딩 다시
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return (): void => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

/** ready: 브라우저 값을 읽었는지 (서버 렌더·첫 렌더엔 false) · profile: 저장된 캐릭터 (없으면 null) */
export function useProfile(): { ready: boolean; profile: PlayerProfile | null } {
  const raw = useSyncExternalStore(subscribe, readRaw, (): string => SSR);
  if (raw === SSR) return { ready: false, profile: null };
  return { ready: true, profile: parseProfile(raw) };
}
