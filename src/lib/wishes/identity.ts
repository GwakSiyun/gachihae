import "server-only";

import { createHmac, randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";

/**
 * 익명 식별 — 로그인 없이 "같은 사람·같은 IP"만 알아보기 위한 값.
 * - 익명 쿠키(gh_aid): 처음 소원을 날리거나 신고할 때 무작위 id를 httpOnly 쿠키로 준다 (브라우저 JS에서 못 읽음)
 * - 저장은 원본이 아니라 HMAC(값, WISH_HASH_SECRET) — DB가 새어도 원래 쿠키·IP를 되돌릴 수 없다
 * 쿠키를 지우면 새 사람으로 보이므로, IP 제한(느슨하게)을 같이 건다.
 */

const COOKIE_NAME = "gh_aid";
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export interface ClientIds {
  clientHash: string;
  ipHash: string;
}

export function hasHashSecret(): boolean {
  return Boolean(process.env.WISH_HASH_SECRET);
}

function hmac(kind: string, value: string): string {
  const secret = process.env.WISH_HASH_SECRET;
  if (!secret) throw new Error("WISH_HASH_SECRET 이 설정되지 않았어요.");
  return createHmac("sha256", secret).update(`${kind}:${value}`).digest("hex");
}

/** Vercel 은 실제 접속 IP를 x-forwarded-for 맨 앞에 넣어 준다. 없으면 "unknown" 한 덩어리로 묶임 */
function clientIp(forwardedFor: string | null, realIp: string | null): string {
  const first = forwardedFor?.split(",")[0]?.trim();
  return first || realIp?.trim() || "unknown";
}

/** 쿠키를 새로 만들지 않고 읽기만 — 내 소원 조회용. 쿠키가 없으면 쓴 소원도 없다 */
export async function readClientHash(): Promise<string | null> {
  const anonId = (await cookies()).get(COOKIE_NAME)?.value;
  return anonId ? hmac("client", anonId) : null;
}

/** Server Action 안에서만 부른다 (쿠키를 새로 줄 수 있는 곳) */
export async function getClientIds(): Promise<ClientIds> {
  const cookieStore = await cookies();
  let anonId = cookieStore.get(COOKIE_NAME)?.value;
  if (!anonId) {
    anonId = randomUUID();
    cookieStore.set(COOKIE_NAME, anonId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: ONE_YEAR_SECONDS,
    });
  }
  const headerStore = await headers();
  const ip = clientIp(headerStore.get("x-forwarded-for"), headerStore.get("x-real-ip"));
  return { clientHash: hmac("client", anonId), ipHash: hmac("ip", ip) };
}
