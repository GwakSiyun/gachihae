"use client";

// 하트 이모트 — 머리 위로 하트 3개가 차례로 떠올랐다 사라짐. timeRef: 하트 시작 뒤 지난 초(하트가 아닐 땐 −1).
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { CanvasTexture, type Sprite } from "three";

const COUNT = 3;
/** 하트 하나가 떠올라 사라지는 시간(초) · 다음 하트까지 간격 */
const LIFE = 1.3;
const GAP = 0.35;
const RISE = 0.55;
const SIZE = 0.17;
const OFFSET_X: readonly number[] = [-0.12, 0.1, -0.01];

function makeHeartTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#ff6f91";
    ctx.beginPath();
    ctx.moveTo(48, 84);
    ctx.bezierCurveTo(6, 54, 10, 14, 34, 14);
    ctx.bezierCurveTo(44, 14, 48, 22, 48, 28);
    ctx.bezierCurveTo(48, 22, 52, 14, 62, 14);
    ctx.bezierCurveTo(86, 14, 90, 54, 48, 84);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.beginPath();
    ctx.ellipse(32, 30, 8, 5, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  return new CanvasTexture(canvas);
}

export default function EmoteHearts({ timeRef, baseY }: { timeRef: RefObject<number>; baseY: number }): React.ReactNode {
  const texture = useMemo((): CanvasTexture => makeHeartTexture(), []);
  useEffect((): (() => void) => (): void => texture.dispose(), [texture]);
  const sprites = useRef<(Sprite | null)[]>([]);

  useFrame((): void => {
    const t = timeRef.current;
    for (let i = 0; i < COUNT; i++) {
      const sprite = sprites.current[i];
      if (!sprite) continue;
      const age = t - i * GAP;
      if (t < 0 || age < 0 || age > LIFE) {
        sprite.visible = false;
        continue;
      }
      const p = age / LIFE;
      sprite.visible = true;
      sprite.position.set(OFFSET_X[i] ?? 0, baseY + p * RISE, 0.05);
      // 처음 0.15 에 커지며 나타나고, 끝 0.4 에 투명해짐
      const grow = Math.min(1, p / 0.15);
      const s = SIZE * (0.4 + 0.6 * grow);
      sprite.scale.set(s, s, 1);
      sprite.material.opacity = Math.min(1, (1 - p) / 0.4);
    }
  });

  return (
    <>
      {Array.from({ length: COUNT }, (_, i) => (
        <sprite
          key={i}
          ref={(node: Sprite | null): void => {
            sprites.current[i] = node;
          }}
          visible={false}
          renderOrder={9}
        >
          <spriteMaterial map={texture} transparent depthTest={false} />
        </sprite>
      ))}
    </>
  );
}
