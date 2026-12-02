"use client";

// 소원 카드 — 하늘 등불을 누르면 화면 가운데에 뜸 (3D 장면이 보낸 이벤트로 열림)
// - 닉네임 + 소원 글 (비공개 소원은 글 없이 안내만 — 글은 서버 밖으로 나오지 않음)
// - 닫기는 오른쪽 위 X / 바깥 누르기
// - [숨기기]: 이 브라우저에서만 그 등불을 가림 (서버·다른 사람 영향 없음)
// - [신고]: 공개 소원만. 서버가 같은 사람 중복 신고는 1번만 세고, 서로 다른 3명이면 자동 숨김. 신고한 등불은 내 화면에서도 가림
import { useEffect, useId, useState, useTransition } from "react";
import { reportWishAction } from "@/app/wishActions";
import { addHidden, readHidden, writeHidden } from "@/lib/wishes/hiddenWishes";
import { LANTERN_COLOR_INFO, formatWishTime } from "@/lib/wishes/lanternColors";
import type { PublicWish } from "@/lib/wishes/types";
import { emitWishHidden, onWishOpen } from "@/lib/wishes/wishEvents";

type CardNotice = { kind: "ok" | "error"; text: string } | null;

/** 오른쪽 위 모서리 X 닫기 */
export function CloseX({ onClick }: { onClick: () => void }): React.ReactNode {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="닫기"
      className="absolute right-3 top-3 grid size-9 place-items-center rounded-full text-sub transition hover:bg-white/10 hover:text-ink"
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  );
}

function hideLocally(id: number): void {
  writeHidden(addHidden(readHidden(), id));
  emitWishHidden(id);
}

export default function WishCard(): React.ReactNode {
  const [wish, setWish] = useState<PublicWish | null>(null);
  const [notice, setNotice] = useState<CardNotice>(null);
  const [confirmReport, setConfirmReport] = useState<boolean>(false);
  const [pending, startTransition] = useTransition();
  const titleId = useId();

  useEffect(
    (): (() => void) =>
      onWishOpen((w): void => {
        setWish(w);
        setNotice(null);
        setConfirmReport(false);
      }),
    [],
  );

  if (!wish) return null;

  const close = (): void => setWish(null);
  const color = LANTERN_COLOR_INFO.find((c) => c.id === wish.color)?.hex ?? "#ffb25e";
  const isPrivate = wish.message === null;

  const hide = (): void => {
    hideLocally(wish.id);
    close();
  };

  const report = (): void => {
    startTransition(async (): Promise<void> => {
      const result = await reportWishAction(wish.id);
      if (result.status === "reported") {
        hideLocally(wish.id);
        setNotice({ kind: "ok", text: "신고했어요. 내 화면에선 가렸고, 여러 사람이 신고하면 모두에게서 숨겨져요." });
      } else {
        setNotice({ kind: "error", text: result.message });
      }
      setConfirmReport(false);
    });
  };

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/45 px-4" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e): void => e.stopPropagation()}
        className="relative w-full max-w-sm rounded-3xl bg-[#1c1a33]/95 px-5 py-5 text-ink shadow-2xl ring-1 ring-white/10 backdrop-blur"
      >
        <CloseX onClick={close} />
        <div className="mb-3 flex items-center gap-2.5 pr-8">
          <span className="block size-4 rounded-full" style={{ background: color, boxShadow: `0 0 12px ${color}` }} aria-hidden />
          <h2 id={titleId} className="text-base font-bold">
            {wish.nickname}님의 소원
          </h2>
        </div>

        {isPrivate ? (
          <p className="rounded-2xl bg-white/5 px-4 py-4 text-sm text-sub">비공개 소원이에요. 글은 쓴 사람만 볼 수 있어요.</p>
        ) : (
          <p className="whitespace-pre-wrap break-words rounded-2xl bg-white/5 px-4 py-4 text-lg leading-relaxed">{wish.message}</p>
        )}

        {notice ? (
          <p
            role={notice.kind === "error" ? "alert" : "status"}
            className={`mt-3 rounded-xl px-3 py-2 text-sm ${notice.kind === "ok" ? "bg-white/10 text-sub" : "bg-[#ff8a7a]/15 text-[#ffb3a8]"}`}
          >
            {notice.text}
          </p>
        ) : null}

        {/* 버튼 위 한 줄: 평소엔 날린 시각, 신고 누르면 "이 소원을 신고할까요?" — 같은 자리·같은 높이라
            카드가 출렁이지 않고 빈칸도 생기지 않음 */}
        <div className="mt-3">
          {notice?.kind === "ok" ? null : confirmReport ? (
            <div className="space-y-2">
              <p className="h-5 text-center text-sm leading-5">이 소원을 신고할까요?</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={(): void => setConfirmReport(false)}
                  className="rounded-2xl bg-white/10 py-3 text-sm font-semibold transition hover:bg-white/20"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={report}
                  disabled={pending}
                  className="rounded-2xl bg-[#ff8a7a] py-3 text-sm font-bold text-[#2a0f0b] transition hover:bg-[#ff6f5c] disabled:opacity-50"
                >
                  {pending ? "신고하는 중…" : "신고하기"}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="h-5 text-center text-xs leading-5 text-sub">{formatWishTime(wish.createdAt)}에 날린 소원</p>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <button type="button" onClick={hide} className="rounded-2xl bg-white/10 py-3 font-semibold transition hover:bg-white/20">
                숨기기
              </button>
              {isPrivate ? (
                <span className="rounded-2xl bg-white/5 py-3 text-center text-sub/60" title="비공개 소원은 글이 안 보여서 신고할 수 없어요">
                  신고
                </span>
              ) : (
                // 신고는 마우스를 올리면 빨갛게 — 되돌릴 수 없는 동작이라는 신호
                <button
                  type="button"
                  onClick={(): void => setConfirmReport(true)}
                  className="rounded-2xl bg-white/10 py-3 font-semibold transition hover:bg-[#ff8a7a]/25 hover:text-[#ffb3a8] hover:ring-1 hover:ring-[#ff8a7a]/60"
                >
                  신고
                </button>
              )}
            </div>
            </div>
          )}
        </div>
        <p className="mt-3 text-center text-[11px] text-sub">숨기기는 내 화면에서만 가려요.</p>
      </div>
    </div>
  );
}
