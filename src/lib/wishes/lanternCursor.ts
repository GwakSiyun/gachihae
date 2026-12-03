// 등불 위 마우스 커서 — 하늘 등불·강 등불이 각자 "내 등불 위에 있음"을 알리고, 하나라도 있으면 손가락 커서.
// (예전엔 하늘 등불 코드가 마우스를 움직일 때마다 커서를 기본으로 되돌려, 강 등불 위 손가락 커서를 지웠다)
const hovering = new Set<string>();

export function setLanternHover(el: HTMLElement, source: string, on: boolean): void {
  if (on) hovering.add(source);
  else hovering.delete(source);
  el.style.cursor = hovering.size > 0 ? "pointer" : "";
}
