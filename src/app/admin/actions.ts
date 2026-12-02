"use server";

import { setTimeout as sleep } from "node:timers/promises";
import { updateTag } from "next/cache";
import { endAdminSession, hasAdminConfig, isAdmin, passwordMatches, startAdminSession } from "@/lib/admin/session";
import { adminHideWish, adminRestoreWish } from "@/lib/wishes/repository";
import { WISHES_CACHE_TAG } from "@/lib/wishes/rules";

/**
 * 관리자 Server Action — 로그인·로그아웃·숨기기·복구.
 * 숨기기/복구는 쿠키를 매번 다시 검사한다 (화면이 열려 있어도 로그인이 끝났으면 거절).
 */

export type AdminLoginState = { status: "idle" } | { status: "error"; message: string };

export async function adminLoginAction(_prev: AdminLoginState, formData: FormData): Promise<AdminLoginState> {
  if (!hasAdminConfig()) return { status: "error", message: "관리자 설정이 아직 없어요. (환경변수)" };
  const value = formData.get("password");
  const input = typeof value === "string" ? value : "";
  if (!passwordMatches(input)) {
    await sleep(800); // 비밀번호 마구 넣어 보기 늦추기
    return { status: "error", message: "비밀번호가 맞지 않아요." };
  }
  await startAdminSession();
  return { status: "idle" };
}

export async function adminLogoutAction(): Promise<void> {
  await endAdminSession();
}

function wishId(formData: FormData): number | null {
  const id = Number(formData.get("id"));
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function adminHideAction(formData: FormData): Promise<void> {
  if (!(await isAdmin())) return;
  const id = wishId(formData);
  if (id === null) return;
  if (await adminHideWish(id)) updateTag(WISHES_CACHE_TAG);
}

export async function adminRestoreAction(formData: FormData): Promise<void> {
  if (!(await isAdmin())) return;
  const id = wishId(formData);
  if (id === null) return;
  if (await adminRestoreWish(id)) updateTag(WISHES_CACHE_TAG);
}
