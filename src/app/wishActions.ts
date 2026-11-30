"use server";

import { randomInt } from "node:crypto";
import { updateTag } from "next/cache";
import { getClientIds, hasHashSecret } from "@/lib/wishes/identity";
import { REJECT_MESSAGES, checkWish } from "@/lib/wishes/moderation";
import { pickNickname } from "@/lib/wishes/nickname";
import { countRecentWishes, hasWishesDb, insertWish, reportWish } from "@/lib/wishes/repository";
import { WISHES_CACHE_TAG, rateLimitMessage } from "@/lib/wishes/rules";
import type { PublicWish } from "@/lib/wishes/types";
import { KNOWN_SOURCES } from "@/lib/source";

/**
 * 소원 날리기 · 신고 (Server Action — 브라우저는 DB에 직접 닿지 않는다).
 * 입력은 브라우저에서 오므로(조작 가능) 길이·내용 검사·도배 제한을 전부 서버에서 다시 한다.
 */

export type SendWishState =
  | { status: "idle" }
  | { status: "sent"; wish: PublicWish }
  | { status: "error"; message: string };

const UNAVAILABLE = "지금은 소원을 받을 수 없어요. 잠시 후 다시 시도해 주세요.";

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function toSource(value: string): string {
  const v = value.trim().toLowerCase();
  return (KNOWN_SOURCES as readonly string[]).includes(v) ? v : "direct";
}

/** 0 이상 1 미만 난수 (닉네임 고르기용) */
function cryptoRandom(): number {
  return randomInt(0, 1_000_000) / 1_000_000;
}

export async function sendWishAction(_prev: SendWishState, formData: FormData): Promise<SendWishState> {
  const checked = checkWish(field(formData, "message"));
  if (!checked.ok) return { status: "error", message: REJECT_MESSAGES[checked.reason] };

  // 봇 막기: 사람 눈에 안 보이는 칸이 채워졌으면 저장하지 않는다.
  // ⚠️ 봇이 눈치채지 못하게 실패라고 하지 않고 "날린 것처럼" 답한다 — 이 등불은 DB에 없고 그 화면에만 잠깐 보인다.
  if (field(formData, "website")) {
    return {
      status: "sent",
      wish: { id: -1, message: checked.message, nickname: "", createdAt: new Date().toISOString() },
    };
  }

  if (!hasWishesDb() || !hasHashSecret()) return { status: "error", message: UNAVAILABLE };

  try {
    const ids = await getClientIds();
    const limited = rateLimitMessage(await countRecentWishes(ids.clientHash, ids.ipHash));
    if (limited) return { status: "error", message: limited };

    const wish = await insertWish({
      message: checked.message,
      nickname: pickNickname(cryptoRandom),
      clientHash: ids.clientHash,
      ipHash: ids.ipHash,
      source: toSource(field(formData, "source")),
    });
    updateTag(WISHES_CACHE_TAG);
    return { status: "sent", wish };
  } catch {
    return { status: "error", message: "등불을 날리지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
}

export type ReportWishResult = { status: "reported" } | { status: "error"; message: string };

export async function reportWishAction(wishId: number): Promise<ReportWishResult> {
  if (!Number.isSafeInteger(wishId) || wishId <= 0) return { status: "error", message: "신고할 소원을 찾지 못했어요." };
  if (!hasWishesDb() || !hasHashSecret()) return { status: "error", message: "지금은 신고를 받을 수 없어요. 잠시 후 다시 시도해 주세요." };

  try {
    const ids = await getClientIds();
    const { result, hidden } = await reportWish(wishId, ids.clientHash);
    if (result === "not_found") return { status: "error", message: "신고할 소원을 찾지 못했어요." };
    if (hidden) updateTag(WISHES_CACHE_TAG);
    // 이미 신고한 소원이어도 사용자에겐 같은 안내 (한 번만 세는 건 서버 규칙)
    return { status: "reported" };
  } catch {
    return { status: "error", message: "신고하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
}
