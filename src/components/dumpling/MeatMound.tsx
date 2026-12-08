// 만두소 알갱이 — 소 넣기·접기 그림이 같이 쓰는 SVG 조각 (부추 초록 · 다진 고기 분홍 · 진한 점)
/** 소 속 알갱이 (부추 초록 · 다진 고기 분홍 · 진한 점) */
export function MeatSpecks(): React.ReactNode {
  const specks: readonly { x: number; y: number; r: number; c: string }[] = [
    { x: -24, y: -10, r: 4, c: "#7fae5b" },
    { x: 8, y: -18, r: 3.6, c: "#7fae5b" },
    { x: 26, y: -2, r: 4.2, c: "#7fae5b" },
    { x: -8, y: 10, r: 3.4, c: "#7fae5b" },
    { x: 18, y: 14, r: 3, c: "#8a4a35" },
    { x: -30, y: 8, r: 3, c: "#8a4a35" },
    { x: -4, y: -6, r: 3.4, c: "#f0b9a0" },
    { x: 14, y: -8, r: 3, c: "#f0b9a0" },
  ];
  return (
    <>
      {specks.map((s) => (
        <circle key={`${s.x},${s.y}`} cx={s.x} cy={s.y} r={s.r} fill={s.c} opacity="0.9" />
      ))}
    </>
  );
}
