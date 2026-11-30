// 소원 글 검사 — 순수 함수 (브라우저 안내용 + 서버 최종 검사에 같이 쓴다. 저장 여부는 항상 서버가 다시 검사)
// 순서: 정리(normalize) → 길이 → 개인정보 패턴 → 금지어

import { ALLOWED_WORDS, BANNED_WORDS } from "./bannedWords";
import { MAX_WISH_LENGTH, NICKNAME_MAX_LENGTH, NICKNAME_MIN_LENGTH } from "./rules";

export type WishRejectReason = "empty" | "too_long" | "personal_info" | "banned";

export type WishCheck = { ok: true; message: string } | { ok: false; reason: WishRejectReason };

export const REJECT_MESSAGES: Record<WishRejectReason, string> = {
  empty: "소원을 적어 주세요.",
  too_long: `소원은 ${MAX_WISH_LENGTH}자까지 적을 수 있어요.`,
  personal_info: "전화번호·이메일·주소(링크)·계정 같은 개인정보는 적을 수 없어요.",
  banned: "다른 사람도 함께 보는 하늘이에요. 고운 말로 적어 주세요.",
};

// 보이지 않는 글자(폭 0 공백·방향 제어 등)와 제어 문자. 이모지 결합용 ZWJ(200D)·ZWNJ(200C)는 남긴다
const INVISIBLE = /[\u0000-\u001f\u007f-\u009f\u00ad\u200b\u200e\u200f\u202a-\u202e\u2060-\u2064\ufeff]/g;

/** 저장할 모양으로 정리: 유니코드 통일(NFKC) · 보이지 않는 글자 제거 · 줄바꿈 포함 공백 하나로 */
export function normalizeWish(raw: string): string {
  return raw.normalize("NFKC").replace(INVISIBLE, "").replace(/\s+/g, " ").trim();
}

/** 화면에 보이는 글자 수 (이모지·결합 문자도 1자로) */
export function visibleLength(text: string): number {
  return Array.from(new Intl.Segmenter("ko", { granularity: "grapheme" }).segment(text)).length;
}

// 숫자 사이 구분자(공백·하이픈·점·괄호)를 빼고 9자리 이상 이어지면 전화번호·주민번호·계좌번호로 본다
const DIGIT_SEPARATORS = /(?<=\d)[\s\-.()]+(?=\d)/g;
const LONG_DIGITS = /\d{9,}/;
const EMAIL = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const HANDLE = /@[a-z0-9._]{3,}/i; // 인스타·트위터 계정
const URL_LIKE = /(https?:\/\/|www\.)|[a-z0-9-]+\.(com|net|org|kr|co|io|me|ly|app|xyz|gg|link|site|shop)\b/i;

export function hasPersonalInfo(text: string): boolean {
  const joined = text.replace(DIGIT_SEPARATORS, "");
  return LONG_DIGITS.test(joined) || EMAIL.test(text) || HANDLE.test(text) || URL_LIKE.test(text);
}

/** 금지어 비교용: 소문자 · 한글/자모/영문만 남김 (띄어쓰기·특수문자·숫자 끼워 넣기 무력화) */
export function compact(text: string): string {
  return text.toLowerCase().replace(/[^a-z가-힣ㄱ-ㆎ]/g, "");
}

const BANNED_COMPACT = BANNED_WORDS.map(compact).filter((w) => w.length > 0);
const ALLOWED_COMPACT = ALLOWED_WORDS.map(compact);

export function hasBannedWord(text: string): boolean {
  let target = compact(text);
  for (const allowed of ALLOWED_COMPACT) target = target.split(allowed).join(" ");
  return BANNED_COMPACT.some((word) => target.includes(word));
}

export function checkWish(raw: string): WishCheck {
  const message = normalizeWish(raw);
  if (message.length === 0) return { ok: false, reason: "empty" };
  if (visibleLength(message) > MAX_WISH_LENGTH) return { ok: false, reason: "too_long" };
  if (hasPersonalInfo(message)) return { ok: false, reason: "personal_info" };
  if (hasBannedWord(message)) return { ok: false, reason: "banned" };
  return { ok: true, message };
}

// 닉네임 — 사용자가 고칠 수 있으므로 소원과 같은 검사(개인정보·금지어) + 2~10자
export type NicknameRejectReason = "length" | "personal_info" | "banned";

export type NicknameCheck = { ok: true; nickname: string } | { ok: false; reason: NicknameRejectReason };

export const NICKNAME_REJECT_MESSAGES: Record<NicknameRejectReason, string> = {
  length: `닉네임은 ${NICKNAME_MIN_LENGTH}~${NICKNAME_MAX_LENGTH}자로 적어 주세요.`,
  personal_info: "닉네임에 개인정보(번호·이메일·계정·링크)는 쓸 수 없어요.",
  banned: "다른 사람도 보는 이름이에요. 고운 말로 지어 주세요.",
};

export function checkNickname(raw: string): NicknameCheck {
  const nickname = normalizeWish(raw);
  const length = visibleLength(nickname);
  if (length < NICKNAME_MIN_LENGTH || length > NICKNAME_MAX_LENGTH) return { ok: false, reason: "length" };
  if (hasPersonalInfo(nickname)) return { ok: false, reason: "personal_info" };
  if (hasBannedWord(nickname)) return { ok: false, reason: "banned" };
  return { ok: true, nickname };
}
