import type { LanternColor, LanternPlace } from "./rules";

// 브라우저로 내려보내도 되는 소원 모양 — 판별용 값(client_hash·ip_hash)·신고 수는 절대 넣지 않는다.
// 서버 → 클라이언트 props 는 JSON 값만이라 시각도 문자열(ISO)로.

/** 모두에게 보이는 등불. 비공개 소원은 message 가 null — 글은 서버(SQL)에서 아예 빼고 보낸다 */
export interface PublicWish {
  id: number;
  message: string | null;
  nickname: string;
  color: LanternColor;
  place: LanternPlace;
  createdAt: string;
}

/** 내 소원 목록 (같은 익명 쿠키로 쓴 것만) — 비공개 글도 보이고, 숨김 처리됐는지도 정직하게 알려 준다 */
export interface MyWish {
  id: number;
  message: string;
  nickname: string;
  color: LanternColor;
  place: LanternPlace;
  isPublic: boolean;
  hidden: boolean;
  createdAt: string;
}

/** 관리자 화면용 — 공개 소원만 글을 보여 줌 (비공개 글은 관리자에게도 안 보임: "글은 나만 볼 수 있어요" 약속) */
export interface AdminWish {
  id: number;
  message: string | null;
  nickname: string;
  color: LanternColor;
  isPublic: boolean;
  reportCount: number;
  hiddenReason: "reports" | "admin" | null;
  createdAt: string;
}
