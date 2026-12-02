"use server";

import { randomInt } from "node:crypto";
import { updateTag } from "next/cache";
import { getClientIds, hasHashSecret, readClientHash } from "@/lib/wishes/identity";
import { NICKNAME_REJECT_MESSAGES, REJECT_MESSAGES, checkNickname, checkWish } from "@/lib/wishes/moderation";
import { nicknameForClient, pickNickname } from "@/lib/wishes/nickname";
import {
  countRecentWishes,
  deleteMyWish,
  getMyWish,
  hasWishesDb,
  insertWish,
  listMyWishes,
  reportWish,
  updateMyWish,
} from "@/lib/wishes/repository";
import { WISHES_CACHE_TAG, rateLimitMessage, toLanternColor, toLanternPlace } from "@/lib/wishes/rules";
import type { MyWish, PublicWish } from "@/lib/wishes/types";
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

/**
 * 폼 칸: message(필수) · color · place(sky|river) · visibility("private"이면 비공개) · nickname(비우면 기기마다 고정된 닉네임) · source · website(봇 막기)
 */
export async function sendWishAction(_prev: SendWishState, formData: FormData): Promise<SendWishState> {
  const checked = checkWish(field(formData, "message"));
  if (!checked.ok) return { status: "error", message: REJECT_MESSAGES[checked.reason] };

  const color = toLanternColor(field(formData, "color"));
  if (!color) return { status: "error", message: "등불 색을 골라 주세요." };
  const place = toLanternPlace(field(formData, "place") || "sky");
  if (!place) return { status: "error", message: "날리기 또는 띄우기를 골라 주세요." };
  const isPublic = field(formData, "visibility") !== "private";

  const rawNickname = field(formData, "nickname").trim();
  // 직접 넣은 닉네임이 없으면 아래에서 기기별 고정 닉네임으로 바꾼다 (봇 응답용으로만 랜덤)
  let nickname = pickNickname(cryptoRandom);
  if (rawNickname) {
    const nick = checkNickname(rawNickname);
    if (!nick.ok) return { status: "error", message: NICKNAME_REJECT_MESSAGES[nick.reason] };
    nickname = nick.nickname;
  }

  // 봇 막기: 사람 눈에 안 보이는 칸이 채워졌으면 저장하지 않는다.
  // ⚠️ 봇이 눈치채지 못하게 실패라고 하지 않고 "날린 것처럼" 답한다 — 이 등불은 DB에 없고 그 화면에만 잠깐 보인다.
  if (field(formData, "website")) {
    return {
      status: "sent",
      wish: { id: -1, message: isPublic ? checked.message : null, nickname, color, place, createdAt: new Date().toISOString() },
    };
  }

  if (!hasWishesDb() || !hasHashSecret()) return { status: "error", message: UNAVAILABLE };

  try {
    const ids = await getClientIds();
    const limited = rateLimitMessage(await countRecentWishes(ids.clientHash, ids.ipHash));
    if (limited) return { status: "error", message: limited };
    if (!rawNickname) nickname = nicknameForClient(ids.clientHash);

    const wish = await insertWish({
      message: checked.message,
      nickname,
      color,
      place,
      isPublic,
      clientHash: ids.clientHash,
      ipHash: ids.ipHash,
      source: toSource(field(formData, "source")),
    });
    updateTag(WISHES_CACHE_TAG);
    // 쓴 사람 화면이라도 모양은 다른 사람과 같게 (비공개면 글은 "내 소원"에서 본다)
    return { status: "sent", wish: isPublic ? wish : { ...wish, message: null } };
  } catch {
    return { status: "error", message: "등불을 날리지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
}

export type ReportWishResult = { status: "reported" } | { status: "error"; message: string };

/** 공개 소원만 신고 가능 (비공개는 글이 안 보여서 신고 대상 아님 — 화면에선 숨기기만) */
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

export type MyWishesResult = { status: "ok"; wishes: MyWish[] } | { status: "error"; message: string };

/**
 * 내 소원 (왼쪽 위). 쿠키가 있어야 해서 캐시된 페이지가 아니라 이 액션으로 읽는다.
 * 쿠키가 없으면 쓴 소원이 없는 것이므로 빈 목록 (가짜로 채우지 않음).
 */
export async function getMyWishesAction(): Promise<MyWishesResult> {
  if (!hasWishesDb() || !hasHashSecret()) return { status: "error", message: "지금은 내 소원을 불러올 수 없어요." };
  try {
    const clientHash = await readClientHash();
    if (!clientHash) return { status: "ok", wishes: [] };
    return { status: "ok", wishes: await listMyWishes(clientHash) };
  } catch {
    return { status: "error", message: "내 소원을 불러오지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
}

function validId(id: number): boolean {
  return Number.isSafeInteger(id) && id > 0;
}

export type MyWishResult = { status: "ok"; wish: MyWish } | { status: "not_mine" } | { status: "error"; message: string };

/**
 * 등불 카드가 "내 소원"인지 서버에서 확인 + 비공개 글도 쓴 사람에겐 보여 주기.
 * 이 기기가 기억한 번호는 힌트일 뿐 — 최종 판단은 익명 쿠키로 서버가 한다.
 */
export async function getMyWishAction(wishId: number): Promise<MyWishResult> {
  if (!validId(wishId)) return { status: "not_mine" };
  if (!hasWishesDb() || !hasHashSecret()) return { status: "error", message: "지금은 내 소원을 불러올 수 없어요." };
  try {
    const clientHash = await readClientHash();
    if (!clientHash) return { status: "not_mine" };
    const wish = await getMyWish(wishId, clientHash);
    return wish ? { status: "ok", wish } : { status: "not_mine" };
  } catch {
    return { status: "error", message: "내 소원을 불러오지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
}

export type EditWishResult = { status: "edited"; wish: PublicWish; message: string } | { status: "error"; message: string };

/** 내 소원 글 고치기 — 처음 쓸 때와 같은 검사(길이·금지어·개인정보)를 다시 하고, 같은 줄을 고친다 */
export async function editWishAction(wishId: number, rawMessage: string): Promise<EditWishResult> {
  if (!validId(wishId)) return { status: "error", message: "고칠 소원을 찾지 못했어요." };
  const checked = checkWish(typeof rawMessage === "string" ? rawMessage : "");
  if (!checked.ok) return { status: "error", message: REJECT_MESSAGES[checked.reason] };
  if (!hasWishesDb() || !hasHashSecret()) return { status: "error", message: UNAVAILABLE };

  try {
    const clientHash = await readClientHash();
    if (!clientHash) return { status: "error", message: "내가 날린 소원만 고칠 수 있어요." };
    const wish = await updateMyWish(wishId, clientHash, checked.message);
    if (!wish) return { status: "error", message: "고칠 수 없는 소원이에요. (내 소원이 아니거나 숨겨진 소원)" };
    updateTag(WISHES_CACHE_TAG);
    return { status: "edited", wish, message: checked.message };
  } catch {
    return { status: "error", message: "고치지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
}

export type DeleteWishResult = { status: "deleted"; kept: boolean } | { status: "error"; message: string };

/** 내 소원 지우기 — 신고 이력이 있으면 기록만 보관(kept), 없으면 진짜 삭제 */
export async function deleteWishAction(wishId: number): Promise<DeleteWishResult> {
  if (!validId(wishId)) return { status: "error", message: "지울 소원을 찾지 못했어요." };
  if (!hasWishesDb() || !hasHashSecret()) return { status: "error", message: "지금은 지울 수 없어요. 잠시 후 다시 시도해 주세요." };

  try {
    const clientHash = await readClientHash();
    if (!clientHash) return { status: "error", message: "내가 날린 소원만 지울 수 있어요." };
    const result = await deleteMyWish(wishId, clientHash);
    if (result === "not_found") return { status: "error", message: "지울 수 없는 소원이에요. (내 소원이 아니거나 이미 지운 소원)" };
    updateTag(WISHES_CACHE_TAG);
    return { status: "deleted", kept: result === "kept" };
  } catch {
    return { status: "error", message: "지우지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
}
