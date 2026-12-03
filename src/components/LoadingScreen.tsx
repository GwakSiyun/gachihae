"use client";

// 첫 로딩 화면 — 새벽 남색 하늘 + 떠오르는 소원 등불 + "같이해맞이" + 바뀌는 멘트 + 진행 막대.
// 진행 막대는 실제 준비 단계(sceneProgress)에 맞춰서만 움직임 (가짜 퍼센트·숫자 없음).
// 첫 화면이 실제로 그려지면 막대 97% 에서 "마을에 도착했어요" → 끝까지 차고 → 부드럽게 사라짐.
// 12초가 지나도 안 끝나면 갇히지 않게 닫음.
import { useEffect, useState } from "react";
import { STAGE_PROGRESS, getSceneStage, laterStage, onSceneStage, type SceneStage } from "@/lib/sceneProgress";

const MESSAGES = [
  "눈 덮인 마을을 그리고 있어요",
  "강물을 흐르게 하고 있어요",
  "석등에 불을 밝히고 있어요",
  "하늘에 소원 등불을 띄우고 있어요",
  "보신각 종을 닦고 있어요",
];
const MESSAGE_MS = 1600;
const FADE_MS = 700;
/** 준비가 끝나고 97% 에서 "도착했어요"를 보여 주는 시간 → 끝까지 채우는 시간 */
const ARRIVED_MS = 800;
const FILL_MS = 450;
/** "도착했어요"를 보여 줄 때 막대 위치 */
const ARRIVED_PROGRESS = 0.97;
const GIVE_UP_MS = 12000;

function Lantern(): React.ReactNode {
  return (
    <svg viewBox="0 0 64 80" className="h-20 w-16 animate-[gh-float_3.2s_ease-in-out_infinite] motion-reduce:animate-none" aria-hidden>
      <defs>
        <radialGradient id="glow" cx="50%" cy="55%" r="50%">
          <stop offset="0%" stopColor="#ffcf7a" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ff9d4d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe7a8" />
          <stop offset="60%" stopColor="#ffb25e" />
          <stop offset="100%" stopColor="#ff8a3d" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="42" r="32" fill="url(#glow)" />
      <path d="M14 20 Q32 13 50 20 L44 62 Q32 66 20 62 Z" fill="url(#body)" />
      <ellipse cx="32" cy="56" rx="6" ry="4" fill="#fffbe6" opacity="0.9" />
    </svg>
  );
}

export default function LoadingScreen(): React.ReactNode {
  const [stage, setStage] = useState<SceneStage>(getSceneStage);
  const [message, setMessage] = useState<number>(0);
  const [full, setFull] = useState<boolean>(false);
  const [leaving, setLeaving] = useState<boolean>(false);
  const [gone, setGone] = useState<boolean>(false);

  useEffect((): (() => void) => onSceneStage((next): void => setStage((prev) => laterStage(prev, next))), []);

  // 멘트 돌리기
  useEffect((): (() => void) => {
    const id = window.setInterval((): void => setMessage((m) => (m + 1) % MESSAGES.length), MESSAGE_MS);
    return (): void => window.clearInterval(id);
  }, []);

  // 다 되면(또는 너무 오래 걸리면) 잠깐 "도착" → 사라지기
  useEffect((): (() => void) | void => {
    if (stage !== "ready") {
      const giveUp = window.setTimeout((): void => setStage("ready"), GIVE_UP_MS);
      return (): void => window.clearTimeout(giveUp);
    }
    const fill = window.setTimeout((): void => setFull(true), ARRIVED_MS);
    const leave = window.setTimeout((): void => setLeaving(true), ARRIVED_MS + FILL_MS);
    const remove = window.setTimeout((): void => setGone(true), ARRIVED_MS + FILL_MS + FADE_MS);
    return (): void => {
      window.clearTimeout(fill);
      window.clearTimeout(leave);
      window.clearTimeout(remove);
    };
  }, [stage]);

  if (gone) return null;
  const ready = stage === "ready";
  const progress = ready ? (full ? 1 : ARRIVED_PROGRESS) : STAGE_PROGRESS[stage];
  return (
    <div
      role="status"
      aria-live="polite"
      className={`sky-fallback absolute inset-0 z-50 flex flex-col items-center justify-center px-8 text-center transition-opacity ${
        leaving ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
      style={{ transitionDuration: `${FADE_MS}ms` }}
    >
      <Lantern />
      <h1 className="mt-5 text-3xl font-bold tracking-tight drop-shadow">같이해맞이</h1>
      <p className="mt-4 h-5 text-sm text-sub">{ready ? "마을에 도착했어요" : MESSAGES[message]}</p>
      <div className="mt-5 h-1.5 w-56 overflow-hidden rounded-full bg-white/15">
        <div
          className="h-full rounded-full bg-[#ffb25e] shadow-[0_0_10px_rgba(255,178,94,0.8)] transition-[width] duration-700 ease-out"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
      <p className="mt-5 text-xs text-sub/80">준비되면 마을을 걸으며 소원을 날릴 수 있어요</p>
    </div>
  );
}
