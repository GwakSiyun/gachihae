// 소원 규칙 숫자 — 2026-11-30 확정. 바꾸면 db/wishes.sql 의 check 제약(40자)도 같이 본다.

export const MAX_WISH_LENGTH = 40;
export const NICKNAME_MIN_LENGTH = 2;
export const NICKNAME_MAX_LENGTH = 10;

/** 등불 색 — db/wishes.sql 의 check 목록과 같아야 한다 */
export const LANTERN_COLORS = ["orange", "pink", "yellow", "sky", "green"] as const;
export type LanternColor = (typeof LANTERN_COLORS)[number];

/** sky = 날리기(하늘) / river = 띄우기(강, 화면은 나중 버전) */
export const LANTERN_PLACES = ["sky", "river"] as const;
export type LanternPlace = (typeof LANTERN_PLACES)[number];

export function toLanternColor(value: string): LanternColor | null {
  return (LANTERN_COLORS as readonly string[]).includes(value) ? (value as LanternColor) : null;
}

export function toLanternPlace(value: string): LanternPlace | null {
  return (LANTERN_PLACES as readonly string[]).includes(value) ? (value as LanternPlace) : null;
}
/** 하늘(또는 강)에 띄우는 최근 등불 수 */
export const VISIBLE_WISH_LIMIT = 50;
/** 서로 다른 사람 이만큼 신고하면 자동 숨김 */
export const AUTO_HIDE_REPORTS = 3;
/** v5 방 나누기 전까지는 한 방 */
export const DEFAULT_ROOM = "hill-01";
export const WISHES_CACHE_TAG = "wishes";

/** 도배 제한 — 같은 사람(익명 쿠키) / 같은 IP */
export const RATE_LIMITS = {
  clientPer30s: 1,
  clientPerHour: 5,
  // 통신사 폰은 여러 사람이 IP 하나를 같이 쓸 수 있어서 느슨하게
  ipPerHour: 20,
} as const;

export interface RecentCounts {
  clientLast30s: number;
  clientLastHour: number;
  ipLastHour: number;
}

/** 제한에 걸리면 안내 문구, 아니면 null */
export function rateLimitMessage(counts: RecentCounts): string | null {
  if (counts.clientLast30s >= RATE_LIMITS.clientPer30s) return "등불이 아직 올라가는 중이에요. 30초 뒤에 다시 날려 주세요.";
  if (counts.clientLastHour >= RATE_LIMITS.clientPerHour) return "한 시간에 소원은 5개까지 날릴 수 있어요. 조금 뒤에 다시 와 주세요.";
  if (counts.ipLastHour >= RATE_LIMITS.ipPerHour) return "지금 이 곳에서 소원이 너무 많이 올라왔어요. 조금 뒤에 다시 시도해 주세요.";
  return null;
}
