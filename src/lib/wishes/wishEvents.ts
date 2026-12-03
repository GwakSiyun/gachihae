// 소원 작성 창(WishComposer) → 3D 장면(SkyLanterns) 알림 — 같은 페이지 안 브라우저 이벤트
// 작성 창과 3D 장면은 따로 불러오는 잎사귀라, 방금 날린 소원을 장면에 바로 띄우려고 window 이벤트로 전달한다.
// (서버에 다시 묻지 않음 — 다른 사람에겐 다음 새로고침 때 서버 목록으로 보임)
import type { PublicWish } from "./types";

const WISH_SENT_EVENT = "gachihae:wish-sent";

function isPublicWish(value: unknown): value is PublicWish {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "number" &&
    (typeof v.message === "string" || v.message === null) &&
    typeof v.nickname === "string" &&
    typeof v.color === "string" &&
    typeof v.place === "string" &&
    typeof v.createdAt === "string"
  );
}

export function emitWishSent(wish: PublicWish): void {
  window.dispatchEvent(new CustomEvent<PublicWish>(WISH_SENT_EVENT, { detail: wish }));
}

/** 구독 — 반환값을 부르면 해제 */
export function onWishSent(handler: (wish: PublicWish) => void): () => void {
  const listener = (e: Event): void => {
    const detail: unknown = (e as CustomEvent<unknown>).detail;
    if (isPublicWish(detail)) handler(detail);
  };
  window.addEventListener(WISH_SENT_EVENT, listener);
  return (): void => window.removeEventListener(WISH_SENT_EVENT, listener);
}

// 등불을 누름 → 소원 카드 열기 (3D 장면 → 카드)
const WISH_OPEN_EVENT = "gachihae:wish-open";

export function emitWishOpen(wish: PublicWish): void {
  window.dispatchEvent(new CustomEvent<PublicWish>(WISH_OPEN_EVENT, { detail: wish }));
}

export function onWishOpen(handler: (wish: PublicWish) => void): () => void {
  const listener = (e: Event): void => {
    const detail: unknown = (e as CustomEvent<unknown>).detail;
    if (isPublicWish(detail)) handler(detail);
  };
  window.addEventListener(WISH_OPEN_EVENT, listener);
  return (): void => window.removeEventListener(WISH_OPEN_EVENT, listener);
}

// 카드에서 [숨기기]·[신고] → 3D 장면에서 그 등불 빼기 (카드 → 장면)
const WISH_HIDDEN_EVENT = "gachihae:wish-hidden";

export function emitWishHidden(id: number): void {
  window.dispatchEvent(new CustomEvent<number>(WISH_HIDDEN_EVENT, { detail: id }));
}

export function onWishHidden(handler: (id: number) => void): () => void {
  const listener = (e: Event): void => {
    const detail: unknown = (e as CustomEvent<unknown>).detail;
    if (typeof detail === "number") handler(detail);
  };
  window.addEventListener(WISH_HIDDEN_EVENT, listener);
  return (): void => window.removeEventListener(WISH_HIDDEN_EVENT, listener);
}

// 내 소원 글을 고침 → 3D 장면의 그 등불 정보도 바꾸기 (카드 → 장면)
const WISH_UPDATED_EVENT = "gachihae:wish-updated";

export function emitWishUpdated(wish: PublicWish): void {
  window.dispatchEvent(new CustomEvent<PublicWish>(WISH_UPDATED_EVENT, { detail: wish }));
}

export function onWishUpdated(handler: (wish: PublicWish) => void): () => void {
  const listener = (e: Event): void => {
    const detail: unknown = (e as CustomEvent<unknown>).detail;
    if (isPublicWish(detail)) handler(detail);
  };
  window.addEventListener(WISH_UPDATED_EVENT, listener);
  return (): void => window.removeEventListener(WISH_UPDATED_EVENT, listener);
}

// 근접 버튼 → 작성 창 열기 (어디서 쓰는지: sky = 하늘로 날리기 · river = 강에 띄우기)
const COMPOSER_OPEN_EVENT = "gachihae:composer-open";

export function emitComposerOpen(place: "sky" | "river"): void {
  window.dispatchEvent(new CustomEvent<"sky" | "river">(COMPOSER_OPEN_EVENT, { detail: place }));
}

export function onComposerOpen(handler: (place: "sky" | "river") => void): () => void {
  const listener = (e: Event): void => {
    const detail: unknown = (e as CustomEvent<unknown>).detail;
    if (detail === "sky" || detail === "river") handler(detail);
  };
  window.addEventListener(COMPOSER_OPEN_EVENT, listener);
  return (): void => window.removeEventListener(COMPOSER_OPEN_EVENT, listener);
}
