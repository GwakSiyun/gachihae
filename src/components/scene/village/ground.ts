// 마을 바닥 — 순수 데이터·함수 (테스트 대상). 단위는 three.js 1 = 약 1m.
// 방향: -z 가 북쪽(해 뜨는 쪽 능선), 카메라는 +z 쪽에서 마을을 비스듬히 내려다본다.
// 장소(보신각·소원등 광장 등) 배치는 다음 PR들에서 이 바닥 위에 하나씩 올린다.

/** 돌 광장 (x, z) · 반지름 — 콘셉트 이미지처럼 카메라 쪽 맨 앞 가운데, 넓게 (v2 캐릭터가 서는 곳) */
export const PLAZA = { center: [0, 2] as const, radius: 5 };

/** 이 반경까지는 바닥이 평평 (건물·길이 언덕에 묻히지 않게) */
export const FLAT_RADIUS = 22; // 보신각 축대 뒤 모서리까지 평평하게
/** 바닥 언덕 계산 기준점 (마을 중심) */
const GROUND_CENTER_Z = -8;

/** 좌표마다 늘 같은 0~1 값 — 순서와 상관없이 같은 높이가 나오게 */
function hash2(x: number, z: number): number {
  const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return v - Math.floor(v);
}

/** 바닥 높이 — 마을 안은 평평, 바깥으로 갈수록 솟는 눈 언덕(살짝 울퉁불퉁) */
export function groundHeight(x: number, z: number): number {
  const d = Math.hypot(x * 0.8, z - GROUND_CENTER_Z);
  if (d <= FLAT_RADIUS) return 0;
  // 완만하게 (예전 0.22 는 너무 가팔라 뒤쪽 능선을 가렸다)
  return (d - FLAT_RADIUS) * 0.1 + hash2(Math.round(x), Math.round(z)) * 0.4;
}
