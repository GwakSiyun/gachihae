// 마을 장소 배치 — 순수 데이터·함수 (테스트 대상). 장소는 PR 하나에 하나씩 추가한다.
// 좌표: (x, z), -z 가 북쪽. 광장(PLAZA)에서 각 장소로 돌길이 난다.
import { PLAZA } from "./ground";

export type Vec2 = readonly [number, number];

/** 소원등 날리기 광장 — 광장 오른쪽 뒤. v1 에서 유일하게 열린 장소 */
export const SKY_DECK = { center: [6.5, -11] as Vec2, radius: 3.2, height: 0.5 };

/** 두 점 사이 돌길 — 가운데 위치·방향·길이 */
export interface PathSegment {
  center: Vec2;
  /** 세로축 회전 (상자의 길이 방향이 a→b 를 향하게) */
  rotationY: number;
  length: number;
}

/** 광장 가장자리에서 장소 가장자리까지 (원 안쪽까지 길이 들어가지 않게) */
export function pathBetween(a: Vec2, aRadius: number, b: Vec2, bRadius: number): PathSegment {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const dist = Math.hypot(dx, dz);
  const ux = dx / dist;
  const uz = dz / dist;
  const start: Vec2 = [a[0] + ux * aRadius, a[1] + uz * aRadius];
  const end: Vec2 = [b[0] - ux * bRadius, b[1] - uz * bRadius];
  return {
    center: [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2],
    rotationY: Math.atan2(dx, dz),
    length: Math.max(0, dist - aRadius - bRadius),
  };
}

/** 소원등 광장 입구가 바라보는 각도 (광장 쪽) — 울타리는 이 방향을 비워 둔다 */
export function deckEntranceAngle(): number {
  return Math.atan2(PLAZA.center[1] - SKY_DECK.center[1], PLAZA.center[0] - SKY_DECK.center[0]);
}

/** 울타리 기둥 위치 (입구 쪽 ±gap 라디안은 비움) */
export function deckFencePosts(count: number, gap: number): Vec2[] {
  const entrance = deckEntranceAngle();
  const r = SKY_DECK.radius - 0.2;
  const posts: Vec2[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const diff = Math.atan2(Math.sin(a - entrance), Math.cos(a - entrance));
    if (Math.abs(diff) < gap) continue;
    posts.push([SKY_DECK.center[0] + Math.cos(a) * r, SKY_DECK.center[1] + Math.sin(a) * r]);
  }
  return posts;
}

/** 입구 양옆 석등 두 개 (입구에서 바깥쪽으로 조금, 길 양옆) */
export function deckEntranceLanterns(): [Vec2, Vec2] {
  const a = deckEntranceAngle();
  const r = SKY_DECK.radius + 0.6;
  const side = 0.42;
  return [
    [SKY_DECK.center[0] + Math.cos(a + side) * r, SKY_DECK.center[1] + Math.sin(a + side) * r],
    [SKY_DECK.center[0] + Math.cos(a - side) * r, SKY_DECK.center[1] + Math.sin(a - side) * r],
  ];
}
