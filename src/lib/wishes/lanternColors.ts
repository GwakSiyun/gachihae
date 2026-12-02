// 등불 색 — 화면에 보여 줄 이름·색값 (브라우저에서도 쓰는 순수 데이터)
// 값 목록은 rules.ts 의 LANTERN_COLORS(= DB check 제약)와 같아야 한다 — 테스트로 확인
import type { LanternColor } from "./rules";

export interface LanternColorInfo {
  id: LanternColor;
  label: string;
  /** 등불 몸통 색 */
  hex: string;
}

export const LANTERN_COLOR_INFO: readonly LanternColorInfo[] = [
  { id: "orange", label: "주황", hex: "#ffb25e" },
  { id: "pink", label: "분홍", hex: "#ff9cc0" },
  { id: "yellow", label: "노랑", hex: "#ffe27a" },
  { id: "sky", label: "하늘", hex: "#9fd4ff" },
  { id: "green", label: "연두", hex: "#b8ef8f" },
];

/** 화면에 보이는 글자 수 (이모지도 1자) — 서버 검사(visibleLength)와 같은 방식 */
export function countChars(text: string): number {
  return Array.from(new Intl.Segmenter("ko", { granularity: "grapheme" }).segment(text.trim())).length;
}

/**
 * 소원 날린 시각 — 한국 시간으로 "12월 1일 오후 2:51".
 * Intl 은 환경(브라우저·서버 Node)마다 "PM"·"오후"가 달라서 직접 계산한다 (한국은 서머타임 없음 → UTC+9 고정)
 */
export function formatWishTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const kst = new Date(d.getTime() + 9 * 60 * 60 * 1000);
  const month = kst.getUTCMonth() + 1;
  const day = kst.getUTCDate();
  const hour24 = kst.getUTCHours();
  const minute = String(kst.getUTCMinutes()).padStart(2, "0");
  const period = hour24 < 12 ? "오전" : "오후";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${month}월 ${day}일 ${period} ${hour12}:${minute}`;
}
