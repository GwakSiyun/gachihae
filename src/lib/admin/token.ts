// 관리자 로그인 토큰 — 순수 함수 (비밀값을 인자로 받아 테스트 가능). 서버에서만 부른다.
// 토큰 = "만료시각.서명" — 서명은 HMAC-SHA256(만료시각, 서버 비밀값). 비밀값을 모르면 만들 수도 고칠 수도 없다.
// 비교는 모두 timingSafeEqual (글자를 하나씩 맞혀 보는 시간 차 공격 방지)
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/** 로그인 유지 시간 — 12시간 */
export const ADMIN_SESSION_SECONDS = 60 * 60 * 12;

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(`admin:${payload}`).digest("hex");
}

/** 길이가 달라도 시간 차 없이 비교 (양쪽을 같은 길이 해시로 바꿔 비교) */
export function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb) && a.length === b.length;
}

export function createAdminToken(nowSeconds: number, secret: string): string {
  const exp = String(nowSeconds + ADMIN_SESSION_SECONDS);
  return `${exp}.${sign(exp, secret)}`;
}

/** 서명이 맞고 아직 만료 전이면 true */
export function verifyAdminToken(token: string | undefined, nowSeconds: number, secret: string): boolean {
  if (!token) return false;
  const dot = token.indexOf(".");
  if (dot <= 0) return false;
  const exp = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!/^\d+$/.test(exp)) return false;
  if (!safeEqual(sig, sign(exp, secret))) return false;
  return Number(exp) > nowSeconds;
}
