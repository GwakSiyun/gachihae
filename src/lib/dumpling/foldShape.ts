// 접은 만두(반달) 모양 값 — 접기·찌기 그림이 같이 쓴다. 순수 값 (SVG 좌표, 가운데 0,0)
export const FOLD_R = 118; // 만두피 반지름 (doughShape 의 FLAT_RADIUS 와 같음)
export const BELLY_RY = 16; // 접힌 쪽 아래로 볼록한 정도

/** 반쪽 면(채우기)과 둥근 테두리(선)를 따로 그림 — 평평한 가장자리에 선이 남으면 접힌 뒤 가로줄·턱이 보여서 */
export const TOP_ARC = `M ${-FOLD_R} 0 A ${FOLD_R} ${FOLD_R} 0 0 1 ${FOLD_R} 0`;
export const BOTTOM_ARC = `M ${-FOLD_R} 0 A ${FOLD_R} ${FOLD_R} 0 0 0 ${FOLD_R} 0`;
export const BELLY_ARC = `M ${-FOLD_R} 0 A ${FOLD_R} ${BELLY_RY} 0 0 0 ${FOLD_R} 0`;

/** 가장자리 주름 각도 (반달 둥근 쪽, 양끝 조금 비움) */
export const PLEATS: readonly number[] = Array.from({ length: 19 }, (_, i) => Math.PI * (0.06 + (0.88 * i) / 18));
