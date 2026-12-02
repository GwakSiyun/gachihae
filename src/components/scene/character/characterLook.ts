// 캐릭터 겉모습 규칙 — 순수 함수 (테스트 대상)
// v2 온보딩: 남/여를 고르고, 한복 색은 랜덤으로 정해져 다음에 와도 같은 색 (저장은 온보딩 작업에서)
// 색은 직접 고른 전통 한복 배색. 저고리(윗옷) · 치마/바지(아랫옷) · 고름·댕기(포인트)

export type Gender = "male" | "female";

export const GENDERS: readonly Gender[] = ["male", "female"];

export interface HanbokColor {
  id: string;
  label: string;
  /** 저고리 */
  top: string;
  /** 치마(여) · 바지(남) */
  bottom: string;
  /** 고름 · 댕기 · 조끼 테두리 */
  accent: string;
}

export const HANBOK_COLORS: readonly HanbokColor[] = [
  { id: "peach", label: "복숭아·다홍", top: "#ffd8c2", bottom: "#e0485a", accent: "#8b3a9e" },
  { id: "yellow", label: "노랑·다홍", top: "#ffe08a", bottom: "#d8364a", accent: "#2f6fd0" },
  { id: "mint", label: "연두·분홍", top: "#c4ebcd", bottom: "#f08fb0", accent: "#d8364a" },
  { id: "sky", label: "하늘·남색", top: "#bcdcff", bottom: "#2f4a9e", accent: "#e0485a" },
  { id: "lilac", label: "연보라·보라", top: "#ddcdf4", bottom: "#6b4fb3", accent: "#ffcf5a" },
  { id: "white", label: "흰·쪽빛", top: "#f7f3ea", bottom: "#3a5f8f", accent: "#d8364a" },
];

/** 저장된 값이 깨져 있어도(직접 고침 등) 목록 안의 색으로 */
export function hanbokColorById(id: string): HanbokColor {
  return HANBOK_COLORS.find((c) => c.id === id) ?? HANBOK_COLORS[0];
}

export function isGender(value: unknown): value is Gender {
  return value === "male" || value === "female";
}

/** rand 는 0 이상 1 미만 — 테스트에선 고정값을 넣는다 */
export function pickHanbokColor(rand: () => number): HanbokColor {
  return HANBOK_COLORS[Math.floor(rand() * HANBOK_COLORS.length)] ?? HANBOK_COLORS[0];
}

/** 캐릭터 크기 (m) — 계단 한 칸 0.3m 기준 */
export const CHARACTER_HEIGHT = 1.15; // 통통한 2등신 — 머리(지름 0.6m)가 키의 절반쯤

export interface WalkPose {
  /** 왼다리 앞뒤 각도(라디안, 앞이 +). 오른다리는 반대 */
  leg: number;
  /** 왼팔 앞뒤 각도 — 다리와 반대로 흔든다 */
  arm: number;
  /** 몸 위아래 튀는 높이 (m) */
  bob: number;
  /** 치마 좌우 흔들림 (라디안) */
  sway: number;
}

/** 걸음 한 번(왼발+오른발)에 걸리는 시간(초) */
export const STRIDE_SECONDS = 0.7;

/**
 * 걷는 자세 — time: 초, speed: 0(서 있음)~1(걷기). 서 있으면 전부 0.
 * 발이 땅에 닿는 순간(다리가 가장 벌어질 때) 몸이 가장 낮고, 다리가 모일 때 가장 높다.
 */
export function walkPose(time: number, speed: number): WalkPose {
  const s = Math.min(1, Math.max(0, speed));
  const phase = (time / STRIDE_SECONDS) * Math.PI * 2;
  const swing = Math.sin(phase);
  return {
    leg: swing * 0.55 * s,
    arm: -swing * 0.45 * s,
    bob: Math.abs(Math.cos(phase)) * 0.04 * s,
    sway: Math.sin(phase) * 0.06 * s,
  };
}

/** 오물오물 한 번(입 벌렸다 닫기)에 걸리는 시간(초) */
export const CHEW_SECONDS = 0.45;

/**
 * 입 벌린 정도 0(다묾)~1(크게 벌림) — 떡국·만두 먹기용. eating 이 false 면 늘 0.
 * 벌린 채로 머무르지 않고 빨리 다물었다 벌리는 오물오물 박자.
 */
export function mouthOpen(time: number, eating: boolean): number {
  if (!eating) return 0;
  const phase = (time / CHEW_SECONDS) * Math.PI * 2;
  return (Math.sin(phase) + 1) / 2;
}
