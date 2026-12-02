"use client";

// 내 소원 — 왼쪽 위 [내 소원] 버튼 → 화면 가운데 목록 창
// 목록은 누를 때마다 Server Action(getMyWishesAction)으로 읽는다 (익명 쿠키 기준이라 캐시된 페이지에 못 넣음).
// 비공개 소원도 내 글은 보이고, 신고·관리자로 숨겨졌으면 숨겨졌다고 정직하게 알려 준다.
import { useId, useState, useTransition } from "react";
import { getMyWishesAction, type MyWishesResult } from "@/app/wishActions";
import { LANTERN_COLOR_INFO, formatWishTime } from "@/lib/wishes/lanternColors";
import { rememberMine } from "@/lib/wishes/myWishes";
import type { MyWish } from "@/lib/wishes/types";
import { CloseX } from "./WishCard";

function colorHex(color: MyWish["color"]): string {
  return LANTERN_COLOR_INFO.find((c) => c.id === color)?.hex ?? "#ffb25e";
}

function MyWishItem({ wish }: { wish: MyWish }): React.ReactNode {
  const hex = colorHex(wish.color);
  return (
    <li className="rounded-2xl bg-white/5 px-4 py-3">
      <p className="whitespace-pre-wrap break-words leading-relaxed">{wish.message}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-sub">
        <span className="block size-2.5 rounded-full" style={{ background: hex, boxShadow: `0 0 8px ${hex}` }} aria-hidden />
        <span>{formatWishTime(wish.createdAt)}</span>
        <span>· {wish.isPublic ? "공개" : "나만 보기"}</span>
        {wish.hidden && <span className="text-[#ffb3a8]">· 다른 사람에겐 숨겨졌어요</span>}
      </div>
    </li>
  );
}

export default function MyWishes(): React.ReactNode {
  const [open, setOpen] = useState<boolean>(false);
  const [result, setResult] = useState<MyWishesResult | null>(null);
  const [pending, startTransition] = useTransition();
  const titleId = useId();

  const show = (): void => {
    setOpen(true);
    setResult(null);
    startTransition(async (): Promise<void> => {
      const next = await getMyWishesAction();
      // 이 기능 전에 날린 소원도 등불 카드에서 [수정][삭제]가 뜨게 번호를 채워 둠
      if (next.status === "ok") rememberMine(next.wishes.map((w) => w.id));
      setResult(next);
    });
  };
  const close = (): void => setOpen(false);

  return (
    <>
      <button
        type="button"
        onClick={show}
        className="pointer-events-auto mt-2 rounded-full bg-black/30 px-3 py-1.5 text-xs font-semibold text-ink ring-1 ring-white/15 backdrop-blur transition hover:bg-black/45"
      >
        내 소원
      </button>

      {open && (
        <div className="pointer-events-auto fixed inset-0 z-20 flex items-center justify-center bg-black/45 px-4" onClick={close}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            onClick={(e): void => e.stopPropagation()}
            className="relative flex max-h-[75dvh] w-full max-w-sm flex-col rounded-3xl bg-[#1c1a33]/95 px-5 py-5 text-ink shadow-2xl ring-1 ring-white/10 backdrop-blur"
          >
            <CloseX onClick={close} />
            <h2 id={titleId} className="mb-1 pr-8 text-base font-bold">
              내 소원
            </h2>
            <p className="mb-3 text-xs text-sub">이 기기에서 날린 소원만 보여요.</p>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {pending || result === null ? (
                <p className="py-8 text-center text-sm text-sub">불러오는 중…</p>
              ) : result.status === "error" ? (
                <p role="alert" className="rounded-xl bg-[#ff8a7a]/15 px-3 py-2 text-sm text-[#ffb3a8]">
                  {result.message}
                </p>
              ) : result.wishes.length === 0 ? (
                <p className="py-8 text-center text-sm text-sub">아직 날린 소원이 없어요.</p>
              ) : (
                <ul className="space-y-2">
                  {result.wishes.map((w) => (
                    <MyWishItem key={w.id} wish={w} />
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
