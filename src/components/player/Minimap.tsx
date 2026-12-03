"use client";

// 미니맵 — 왼쪽 위 [내 소원] 아래. 장소를 둥근 타일 + 아이콘으로 (실제 방향대로 배치), 광장에서 짧은 연결선.
// 지금 있는 장소 타일을 강조하고 그 위에 보는 방향 화살표. 위치는 매 프레임 playerState 를 읽되, 장소가 바뀔 때만 다시 그림
// (화살표 방향은 매 프레임 ref 로 직접 돌림).
import { useEffect, useRef, useState } from "react";
import { MAP_LINKS, MAP_NODES, arrowRotation, nearestNode, type MapNodeId } from "@/lib/player/minimapLayout";
import { playerState } from "@/lib/player/playerState";

const TILE = 30; // 타일 한 변 (px)
const GAP = 12; // 타일 사이 (px)
const PAD = 7;
const SIZE = PAD * 2 + TILE * 3 + GAP * 2;

const center = (col: number, row: number): [number, number] => [
  PAD + col * (TILE + GAP) + TILE / 2,
  PAD + row * (TILE + GAP) + TILE / 2,
];

export default function Minimap(): React.ReactNode {
  const [here, setHere] = useState<MapNodeId>("plaza");
  const arrow = useRef<HTMLDivElement>(null);

  useEffect((): (() => void) => {
    let frame = 0;
    let last: MapNodeId = "plaza";
    const tick = (): void => {
      if (arrow.current) arrow.current.style.transform = `rotate(${arrowRotation(playerState.facing).toFixed(1)}deg)`;
      const next = nearestNode(playerState.x, playerState.z);
      if (next !== last) {
        last = next;
        setHere(next);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return (): void => cancelAnimationFrame(frame);
  }, []);

  const byId = new Map(MAP_NODES.map((n) => [n.id, n]));
  return (
    <div
      className="pointer-events-none relative mt-2 rounded-2xl bg-[#1d2550]/70 ring-1 ring-white/15 backdrop-blur"
      style={{ width: SIZE, height: SIZE }}
      aria-hidden
    >
      {/* 연결선 */}
      <svg className="absolute inset-0" width={SIZE} height={SIZE}>
        {MAP_LINKS.map(([a, b]) => {
          const na = byId.get(a);
          const nb = byId.get(b);
          if (!na || !nb) return null;
          const [x1, y1] = center(na.col, na.row);
          const [x2, y2] = center(nb.col, nb.row);
          return <line key={`${a}-${b}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(222,226,245,0.35)" strokeWidth={5} strokeLinecap="round" />;
        })}
      </svg>
      {/* 장소 타일 */}
      {MAP_NODES.map((n) => {
        const active = n.id === here;
        return (
          <div
            key={n.id}
            className={`absolute grid place-items-center rounded-[10px] text-[15px] leading-none transition ${
              n.locked ? "bg-white/25 opacity-50" : "bg-[#eef0fa]"
            } ${active ? "ring-2 ring-[#ffcf6e] shadow-[0_0_10px_rgba(255,207,110,0.7)]" : ""}`}
            style={{ left: PAD + n.col * (TILE + GAP), top: PAD + n.row * (TILE + GAP), width: TILE, height: TILE }}
            title={n.label}
          >
            <span>{n.icon}</span>
            {active && (
              // 보는 방향 화살표 (북쪽이 위) — 타일 오른쪽 아래 모서리
              <div ref={arrow} className="absolute -bottom-2 -right-2 grid size-4 place-items-center rounded-full bg-[#ffcf6e] ring-2 ring-[#1d2550]">
                <svg viewBox="0 0 10 10" className="size-2.5" aria-hidden>
                  <path d="M5 0.5 L9 9 L5 6.6 L1 9 Z" fill="#1d2550" />
                </svg>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
