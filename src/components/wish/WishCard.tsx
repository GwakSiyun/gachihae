"use client";

// 소원 카드 — 하늘 등불을 누르면 화면 가운데에 뜸 (3D 장면이 보낸 이벤트로 열림)
// - 닉네임 + 소원 글 (비공개 소원은 글 없이 안내만 — 글은 서버 밖으로 나오지 않음)
// - 닫기는 오른쪽 위 X / 바깥 누르기
// - [숨기기]: 이 브라우저에서만 그 등불을 가림 (서버·다른 사람 영향 없음)
// - [신고]: 공개 소원만. 서버가 같은 사람 중복 신고는 1번만 세고, 서로 다른 3명이면 자동 숨김. 신고한 등불은 내 화면에서도 가림
// - 내 소원(이 기기가 기억한 번호 + 서버가 쿠키로 확인)이면 [숨기기][신고] 대신 [수정][삭제] (OwnWishControls)
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { getMyWishAction, reportWishAction } from "@/app/wishActions";
import { addHidden, readHidden, writeHidden } from "@/lib/wishes/hiddenWishes";
import { LANTERN_COLOR_INFO, formatWishTime } from "@/lib/wishes/lanternColors";
import { forgetMine, readMine } from "@/lib/wishes/myWishes";
import type { MyWish, PublicWish } from "@/lib/wishes/types";
import { emitWishHidden, onWishOpen } from "@/lib/wishes/wishEvents";
import OwnWishControls from "./OwnWishControls";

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
  // 내 소원: mine = 이 기기가 기억한 번호(힌트), own = 서버가 쿠키로 확인한 내 소원(비공개 글 포함)
  const [mine, setMine] = useState<boolean>(false);
  const [own, setOwn] = useState<MyWish | null>(null);
  const [loadingOwn, startLoadingOwn] = useTransition();
  const openedId = useRef<number | null>(null);
  const titleId = useId();

  useEffect(
    (): (() => void) =>
      onWishOpen((w): void => {
        const isMine = readMine().includes(w.id);
        openedId.current = w.id;
        setWish(w);
        setNotice(null);
        setConfirmReport(false);
        setMine(isMine);
        setOwn(null);
        if (!isMine) return;
        startLoadingOwn(async (): Promise<void> => {
          const result = await getMyWishAction(w.id);
          if (openedId.current !== w.id) return; // 그새 다른 등불을 열었으면 버림
          if (result.status === "ok") setOwn(result.wish);
          else if (result.status === "not_mine") {
            forgetMine(w.id); // 기억이 틀렸으면(쿠키가 바뀜 등) 다른 사람 소원처럼
            setMine(false);
          } else setNotice({ kind: "error", text: result.message });
        });
      }),
    [],
  );

  if (!wish) return null;

  const close = (): void => {
    openedId.current = null;
    setWish(null);
  };
  const color = LANTERN_COLOR_INFO.find((c) => c.id === wish.color)?.hex ?? "#ffb25e";
  const isPrivate = wish.message === null;
  // 내 소원이면 비공개여도 내 글을 보여 줌
  const text = own ? own.message : wish.message;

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
          {mine && <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-sub">내 소원</span>}
        </div>

        {text === null ? (
          <p className="rounded-2xl bg-white/5 px-4 py-4 text-sm text-sub">비공개 소원이에요. 글은 쓴 사람과 운영자만 볼 수 있어요.</p>
        ) : (
          <div className="rounded-2xl bg-white/5 px-4 py-4">
            <p className="whitespace-pre-wrap break-words text-lg leading-relaxed">{text}</p>
            {own && !own.isPublic && <p className="mt-1 text-xs text-sub">나만 보기 — 다른 사람에겐 글이 안 보여요</p>}
          </div>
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
          {mine ? (
            <OwnWishControls
              key={wish.id}
              wishId={wish.id}
              createdAt={wish.createdAt}
              place={wish.place}
              own={own}
              loading={loadingOwn}
              onEdited={(next, message): void => {
                setWish(next);
                setOwn((prev) => (prev ? { ...prev, message } : prev));
                setNotice({ kind: "ok", text: "고쳤어요." });
              }}
              onDeleted={close}
              onError={(message): void => setNotice({ kind: "error", text: message })}
            />
          ) : notice?.kind === "ok" ? null : confirmReport ? (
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
              <p className="h-5 text-center text-xs leading-5 text-sub">{formatWishTime(wish.createdAt)}에 {wish.place === "river" ? "띄운" : "날린"} 소원</p>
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
        <p className="mt-3 text-center text-[11px] text-sub">
          {mine ? "이 기기에서 내가 날린 소원이에요." : "숨기기는 내 화면에서만 가려요."}
        </p>
      </div>
    </div>
  );
}
