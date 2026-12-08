// 마을 공용 색 — 콘셉트 이미지처럼 "흰 눈 · 회색 돌 · 갈색 나무 · 주황 불빛"으로 색을 나눈다.
// (예전엔 파일마다 라벤더빛 돌·눈을 따로 정해 + 보랏빛 조명까지 겹쳐 화면 전체가 같은 보라로 보였다)
// 색을 바꿀 땐 여기만 고치면 마을 전체가 같이 바뀐다.
export const PALETTE = {
  snow: "#f4f2f9",
  snowShade: "#e6e4f0", // 넓은 눈 바닥 (조금 어둡게 — 위의 눈 모자와 구분)
  stone: "#aeacbb",
  stoneDark: "#8a889c",
  stoneCap: "#c8c6d3",
  path: "#a19eb2",
  pathGap: "#5d5973", // 돌길 돌 사이 틈(흙·눈 그늘)
  paving: "#cbc8d6",
  pavingInner: "#d9d6e2",
  riverBank: "#7d7a92",
  wood: "#7a4a33",
} as const;
