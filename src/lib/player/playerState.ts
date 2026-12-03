// 내 캐릭터 위치·바라보는 방향 — 3D 장면(PlayerController)이 매 프레임 쓰고, 미니맵(DOM)이 매 프레임 읽는다.
// 매 프레임 바뀌는 값이라 React 상태가 아니라 공유 객체로 (다시 그리기 없음).
export const playerState = {
  x: 0,
  z: 2,
  /** 캐릭터가 보는 방향 — 진행 방향 (sin, cos) = (x, z) */
  facing: Math.PI,
};
