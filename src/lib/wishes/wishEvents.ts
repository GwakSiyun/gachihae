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
