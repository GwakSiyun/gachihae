// 만두 게임 단계 정보 — 순수 데이터 (테스트 대상). 단계마다 게이지 한 번(접기만 두 번)으로 진행한다.
// 3단계(접기)는 다음 PR.

export type StepId = "dough" | "filling";

/** 한 단계 안의 진행 상태 — ready: 게이지 움직임 · acting: 성공해서 연출 중 · miss: 실패 연출 · done: 단계 끝 */
export type StepPhase = "ready" | "acting" | "miss" | "done";

export interface StepInfo {
  id: StepId;
  title: string;
  /** 게이지 아래 버튼 글자 */
  button: string;
  actMessage: string;
  doneMessage: string;
}

export const STEPS: readonly StepInfo[] = [
  { id: "dough", title: "만두피 밀기", button: "밀기!", actMessage: "쓱~ 밀어요!", doneMessage: "예쁜 만두피가 됐어요!" },
  { id: "filling", title: "소 넣기", button: "소 넣기!", actMessage: "콕! 올려요", doneMessage: "소가 쏙 올라갔어요!" },
];

/** 다음 단계 (마지막이면 null — 접기가 붙기 전까지는 소 넣기가 마지막) */
export function nextStep(id: StepId): StepInfo | null {
  const i = STEPS.findIndex((s) => s.id === id);
  return STEPS[i + 1] ?? null;
}
