// 연출 계산 공통 — 순수 함수
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** 처음·끝은 천천히 */
export const ease = (t: number): number => t * t * (3 - 2 * t);
/** 구간 [from, to] 안에서의 진행 0~1 (구간 밖은 0 또는 1) */
export const segment = (p: number, from: number, to: number): number => clamp01((p - from) / (to - from));
