// 요리 미니 게임 단계 정보 — 순수 데이터 (테스트 대상). 만두·떡국 모두 단계마다 게이지 한 번.

export type RecipeId = "mandu" | "tteokguk";

export type StepId =
  | "dough" | "filling" | "folding" | "steaming" // 만두: 피 밀기 → 소 넣기 → 접기 → 찌기
  | "slicing" | "broth" | "toppings" | "serving"; // 떡국: 떡 썰기 → 국물 우리기 → 재료 준비 → 담기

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

export const RECIPES: Record<RecipeId, readonly StepInfo[]> = {
  mandu: [
    { id: "dough", title: "만두피 밀기", button: "밀기!", actMessage: "쓱~ 밀어요!", doneMessage: "예쁜 만두피가 됐어요!" },
    { id: "filling", title: "소 넣기", button: "소 넣기!", actMessage: "콕! 올려요", doneMessage: "소가 쏙 올라갔어요!" },
    { id: "folding", title: "만두 접기", button: "접기!", actMessage: "꾹~ 접어요", doneMessage: "예쁘게 접었어요! 이제 쪄 볼까요?" },
    { id: "steaming", title: "만두 찌기", button: "찌기!", actMessage: "모락모락~", doneMessage: "맛있는 만두가 완성됐어요!" },
  ],
  tteokguk: [
    { id: "slicing", title: "떡 썰기", button: "썰기!", actMessage: "쓱쓱~ 썰어요!", doneMessage: "예쁜 떡이 썰렸어요!" },
    { id: "broth", title: "국물 우리기", button: "우리기!", actMessage: "빙글빙글~", doneMessage: "진한 국물이 우러났어요!" },
    { id: "toppings", title: "재료 준비", button: "준비!", actMessage: "차곡차곡~", doneMessage: "고명이 준비됐어요!" },
    { id: "serving", title: "그릇에 담기", button: "담기!", actMessage: "솔솔~ 올려요", doneMessage: "맛있는 떡국이 완성됐어요!" },
  ],
};

/** 다음 단계 (마지막이면 null) */
export function nextStep(recipe: RecipeId, id: StepId): StepInfo | null {
  const steps = RECIPES[recipe];
  const i = steps.findIndex((s) => s.id === id);
  return steps[i + 1] ?? null;
}
