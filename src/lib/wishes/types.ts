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
  /** 신고를 한 번이라도 받았는지 — 지울 때 "기록은 보관돼요" 안내용 (몇 번인지·누가인지는 안 알려 줌) */
  reported: boolean;
  createdAt: string;
}

/** 관리자 화면용 — 비공개 소원도 글을 보여 줌 (운영 확인용 — 입력 화면에서 "나와 운영자만 볼 수 있어요"라고 미리 알림) */
export interface AdminWish {
  id: number;
  message: string | null;
  nickname: string;
  color: LanternColor;
  isPublic: boolean;
  reportCount: number;
  hiddenReason: "reports" | "admin" | null;
  /** 작성자가 지웠지만 신고 이력이 있어 보관 중 */
  deletedByAuthor: boolean;
  createdAt: string;
}
