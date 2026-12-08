"use client";

// 부적 받기 창 — ① 종류(건강·연애·취업·재물) 고르기 → ② 그 종류의 4장 중 랜덤 1장 보여 주기.
// 이미지는 미리 줄여 둔 가벼운 webp(public/charms)라 Next 이미지 최적화 없이 바로 보여 준다.
// [다시 뽑기]는 방금 나온 장을 빼고 뽑고, 횟수 제한은 없음. [이미지 저장]은 폰에선 공유창의 "이미지 저장"(iOS 와 같은 이름), PC에선 원본 PNG 내려받기이고, [공유]는 이미지째 공유창(폰) · 안 되면 링크 복사(PC).
import Image from "next/image";
import { useEffect, useId, useState } from "react";
import { CHARM_KINDS, allCharmImageSrcs, kindInfo, pickCharm, charmImageSrc, type Charm, type CharmKind } from "@/lib/charms/charms";
import { onCharmOpen } from "@/lib/charms/charmEvents";
import { charmFileName, charmOriginalSrc, saveCharm, shareCharm, type ShareResult } from "@/lib/charms/charmShare";
import { onZone } from "@/lib/player/zones";

const QUIET_BUTTON = "rounded-xl bg-white/10 py-3 ring-1 ring-white/15 transition active:scale-95";

const SHARE_MESSAGE: Record<ShareResult, string | null> = {
  shared: null,
  copied: "링크를 복사했어요",
  cancelled: null,
  failed: "공유하지 못했어요. 잠시 뒤 다시 해 주세요",
};

/** 원본 이미지를 받아 File 로 (실패하면 null) */
async function fetchCharmFile(charm: Charm): Promise<File | null> {
  try {
    const res = await fetch(charmOriginalSrc(charm));
    if (!res.ok) return null;
    return new File([await res.blob()], charmFileName(charm), { type: "image/png" });
  } catch {
    return null;
  }
}

/** 파일 내려받기 (PC) */
function downloadFile(file: File): void {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  window.setTimeout((): void => URL.revokeObjectURL(url), 10000);
}

export default function CharmShopModal(): React.ReactNode {
  const titleId = useId();
  const [open, setOpen] = useState<boolean>(false);
  const [charm, setCharm] = useState<Charm | null>(null);
  const [busy, setBusy] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);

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
  const draw = (kind: CharmKind, exclude?: number): void => {
    setNotice(null);
    setCharm(pickCharm(kind, Math.random, exclude));
  };

  // 저장 — 폰은 공유창의 "이미지 저장"(사진첩), PC는 파일 내려받기
  const save = async (c: Charm): Promise<void> => {
    setBusy(true);
    setNotice(null);
    const file = await fetchCharmFile(c);
    if (file) {
      await saveCharm(file, {
        preferShare: window.matchMedia("(pointer: coarse)").matches,
        share: typeof navigator.share === "function" ? (d): Promise<void> => navigator.share(d) : undefined,
        canShare: typeof navigator.canShare === "function" ? (d): boolean => navigator.canShare(d) : undefined,
        download: downloadFile,
      });
    } else {
      setNotice("저장하지 못했어요. 잠시 뒤 다시 해 주세요");
    }
    setBusy(false);
  };

  const share = async (c: Charm): Promise<void> => {
    setBusy(true);
    setNotice(null);
    const file = await fetchCharmFile(c);
    const result = await shareCharm(c, file, {
      share: typeof navigator.share === "function" ? (d): Promise<void> => navigator.share(d) : undefined,
      canShare: typeof navigator.canShare === "function" ? (d): boolean => navigator.canShare(d) : undefined,
      writeText: navigator.clipboard ? (t): Promise<void> => navigator.clipboard.writeText(t) : undefined,
    });
    setNotice(SHARE_MESSAGE[result]);
    setBusy(false);
  };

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
            {/* 금빛 하나(저장) · 회색 둘 · 글자 링크 하나 — 눈이 저장으로 먼저 가게 */}
            <div className="space-y-2 text-sm font-bold">
              <button
                type="button"
                disabled={busy}
                onClick={(): void => void save(charm)}
                className="w-full rounded-xl bg-[#f0b35a] py-3.5 text-[#2a1a06] transition active:scale-[0.98] disabled:opacity-60"
              >
                이미지 저장
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={(): void => void share(charm)}
                  className={`${QUIET_BUTTON} disabled:opacity-60`}
                >
                  공유
                </button>
                <button type="button" onClick={(): void => draw(charm.kind, charm.number)} className={QUIET_BUTTON}>
                  다시 뽑기
                </button>
              </div>
              <button
                type="button"
                onClick={(): void => {
                  setNotice(null);
                  setCharm(null);
                }}
                className="w-full py-1.5 text-xs font-medium text-sub underline-offset-2 hover:underline"
              >
                다른 종류 부적 보기
              </button>
            </div>
            {notice && (
              <p role="status" className="text-center text-xs text-sub">
                {notice}
              </p>
            )}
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
