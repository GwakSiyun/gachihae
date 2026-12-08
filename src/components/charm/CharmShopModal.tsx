"use client";

// 부적 받기 창 — ① 종류(건강·연애·취업·재물) 고르기 → ② 그 종류의 4장 중 랜덤 1장 보여 주기.
// 이미지는 미리 줄여 둔 가벼운 webp(public/charms)라 Next 이미지 최적화 없이 바로 보여 준다.
// [다시 뽑기]는 방금 나온 장을 빼고 뽑고, 횟수 제한은 없음. 이미지 저장·공유는 다음 PR.
import Image from "next/image";
import { useEffect, useId, useState } from "react";
import { CHARM_KINDS, allCharmImageSrcs, kindInfo, pickCharm, charmImageSrc, type Charm, type CharmKind } from "@/lib/charms/charms";
import { onCharmOpen } from "@/lib/charms/charmEvents";
import { onZone } from "@/lib/player/zones";

export default function CharmShopModal(): React.ReactNode {
  const titleId = useId();
  const [open, setOpen] = useState<boolean>(false);
  const [charm, setCharm] = useState<Charm | null>(null);

  useEffect(
    (): (() => void) =>
      onCharmOpen((): void => {
        setCharm(null);
        setOpen(true);
      }),
    [],
  );

  // 가게 앞에 서면 부적 16장(합쳐서 약 0.6MB)을 미리 받아 둠 — 뽑는 순간 바로 보이게
  useEffect(
    (): (() => void) =>
      onZone((zone): void => {
        if (zone === "charm") for (const src of allCharmImageSrcs()) new window.Image().src = src;
      }),
    [],
  );

  if (!open) return null;

  const close = (): void => setOpen(false);
  const draw = (kind: CharmKind, exclude?: number): void => setCharm(pickCharm(kind, Math.random, exclude));

  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/45 px-4" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e): void => e.stopPropagation()}
        className="relative max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-3xl bg-[#1c1a33]/95 px-5 py-5 text-ink shadow-2xl ring-1 ring-white/10 backdrop-blur"
      >
        <button
          type="button"
          aria-label="닫기"
          onClick={close}
          className="absolute right-3 top-3 grid size-8 place-items-center rounded-full text-lg text-sub hover:bg-white/10"
        >
          ×
        </button>
        <h2 id={titleId} className="mb-3 pr-8 text-lg font-bold">
          {charm ? `${kindInfo(charm.kind).label} 부적이 나왔어요` : "어떤 부적을 받을까요?"}
        </h2>

        {charm ? (
          <div className="space-y-4">
            <Image
              key={`${charm.kind}-${charm.number}`}
              src={charmImageSrc(charm)}
              alt={`${kindInfo(charm.kind).label} 새해 부적`}
              width={896}
              height={1200}
              sizes="(max-width: 384px) 90vw, 340px"
              priority
              unoptimized
              className="mx-auto max-h-[55dvh] w-auto rounded-xl shadow-lg"
            />
            <div className="grid grid-cols-2 gap-2 text-sm font-bold">
              <button
                type="button"
                onClick={(): void => draw(charm.kind, charm.number)}
                className="rounded-xl bg-[#c4302b] py-3 text-white transition active:scale-95"
              >
                다시 뽑기
              </button>
              <button
                type="button"
                onClick={(): void => setCharm(null)}
                className="rounded-xl bg-white/10 py-3 ring-1 ring-white/15 transition active:scale-95"
              >
                다른 부적
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {CHARM_KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={(): void => draw(k.id)}
                className="flex flex-col items-center gap-1 rounded-2xl bg-white/5 py-5 ring-1 ring-white/15 transition hover:bg-white/10 active:scale-95"
              >
                <span className="text-3xl">{k.icon}</span>
                <span className="text-base font-bold">{k.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
