// 이 기기에서 날린 내 소원 번호 — 등불 카드에서 [숨기기][신고] 대신 [수정][삭제]를 보여 줄지 정하는 힌트.
// 닉네임은 다른 사람과 겹칠 수 있어서 번호로 판단한다. 실제 수정·삭제는 서버가 익명 쿠키로 다시 확인한다.
// 토큰·개인정보가 아니라 소원 번호 목록이라 localStorage 에 둬도 된다. (숨긴 소원 목록과 같은 형식)
import { addHidden, parseHidden } from "./hiddenWishes";

export const MY_WISHES_KEY = "gachihae:my-wishes";

/** 하나 빼기 (지웠거나 서버가 "내 것 아님"이라고 한 번호) */
export function removeId(list: readonly number[], id: number): number[] {
  return list.filter((v) => v !== id);
}

/** 서버에서 받은 내 소원 번호를 합치기 (이 기능 전에 날린 소원도 채워짐) */
export function mergeIds(list: readonly number[], ids: readonly number[]): number[] {
  return ids.reduce<number[]>((acc, id) => addHidden(acc, id), [...list]);
}

export function readMine(): number[] {
  try {
    return parseHidden(window.localStorage.getItem(MY_WISHES_KEY));
  } catch {
    return [];
  }
}

function writeMine(list: readonly number[]): void {
  try {
    window.localStorage.setItem(MY_WISHES_KEY, JSON.stringify(list));
  } catch {
    // 저장 못 하면 다음에 [내 소원]을 열 때 다시 채워짐
  }
}

export function rememberMine(ids: readonly number[]): void {
  writeMine(mergeIds(readMine(), ids.filter((id) => Number.isSafeInteger(id) && id > 0)));
}

export function forgetMine(id: number): void {
  writeMine(removeId(readMine(), id));
}
