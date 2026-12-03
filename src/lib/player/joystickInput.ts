// 조이스틱(화면 DOM) → 3D 장면 캐릭터로 입력 전달 — 매 프레임 읽는 값이라 React 상태가 아니라 공유 객체로.
// x: 오른쪽 +, y: 앞 +, 길이 0~1
export const joystickInput = { x: 0, y: 0 };

export function setJoystick(x: number, y: number): void {
  joystickInput.x = x;
  joystickInput.y = y;
}
