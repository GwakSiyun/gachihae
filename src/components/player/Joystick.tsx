"use client";

// 폰 조이스틱 — 왼쪽 아래. 터치 화면에서만 보임(마우스 PC 는 WASD).
// 누른 손가락을 붙잡고(setPointerCapture) 가운데에서 끈 만큼 캐릭터가 걷는다. 값은 joystickInput 공유 객체로 장면에 전달.
import { useRef, useState } from "react";
import { setJoystick } from "@/lib/player/joystickInput";

const RADIUS = 46; // 손잡이가 움직이는 반경 (px)

export default function Joystick(): React.ReactNode {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const update = (clientX: number, clientY: number): void => {
    const el = base.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    let dx = clientX - (r.left + r.width / 2);
    let dy = clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > RADIUS) {
      dx = (dx / len) * RADIUS;
      dy = (dy / len) * RADIUS;
    }
    setKnob({ x: dx, y: dy });
    setJoystick(dx / RADIUS, -dy / RADIUS);
  };
  const release = (): void => {
    setKnob({ x: 0, y: 0 });
    setJoystick(0, 0);
  };

  return (
    <div
      ref={base}
      role="presentation"
      onPointerDown={(e): void => {
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e.clientX, e.clientY);
      }}
      onPointerMove={(e): void => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) update(e.clientX, e.clientY);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      className="absolute bottom-[max(env(safe-area-inset-bottom),1.25rem)] left-[max(env(safe-area-inset-left),1.25rem)] z-10 hidden size-32 touch-none select-none rounded-full bg-black/25 ring-1 ring-white/20 backdrop-blur-sm pointer-coarse:block"
    >
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 size-14 rounded-full bg-white/70 shadow-lg"
        style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
      />
    </div>
  );
}
