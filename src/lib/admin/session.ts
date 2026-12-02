import "server-only";

import { cookies } from "next/headers";
import { createAdminToken, safeEqual, verifyAdminToken, ADMIN_SESSION_SECONDS } from "./token";

/**
 * 관리자 로그인 — 비밀번호(ADMIN_PASSWORD)와 서명 비밀값(ADMIN_SESSION_SECRET)은 서버 전용 환경변수.
 * 브라우저로 보내는 코드에는 절대 안 들어감 (NEXT_PUBLIC_ 아님). 로그인하면 httpOnly 쿠키(12시간)만 남는다.
 */
const COOKIE = "gh_admin";

export function hasAdminConfig(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_SESSION_SECRET);
}

const nowSeconds = (): number => Math.floor(Date.now() / 1000);

export async function isAdmin(): Promise<boolean> {
  // 쿠키를 먼저 읽어야 이 화면이 요청마다 그려짐 (먼저 return 하면 빌드 때 로그인 화면이 굳어 버림)
  const token = (await cookies()).get(COOKIE)?.value;
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) return false;
  return verifyAdminToken(token, nowSeconds(), secret);
}

export function passwordMatches(input: string): boolean {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return false;
  return safeEqual(input, password);
}

/** Server Action 안에서만 (쿠키를 쓸 수 있는 곳) */
export async function startAdminSession(): Promise<void> {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("ADMIN_SESSION_SECRET 이 설정되지 않았어요.");
  (await cookies()).set(COOKIE, createAdminToken(nowSeconds(), secret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: ADMIN_SESSION_SECONDS,
  });
}

export async function endAdminSession(): Promise<void> {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
}
