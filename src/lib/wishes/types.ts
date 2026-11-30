// 브라우저로 내려보내도 되는 소원 모양 — 판별용 값(client_hash·ip_hash)·신고 수는 절대 넣지 않는다.
// 서버 → 클라이언트 props 는 JSON 값만이라 시각도 문자열(ISO)로.
export interface PublicWish {
  id: number;
  message: string;
  nickname: string;
  createdAt: string;
}
