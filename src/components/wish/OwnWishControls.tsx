// 내 소원 카드 아래쪽 — [수정][삭제] (WishCard 에서만 쓰는 client 잎사귀, 'use client' 는 부모에 있음)
// - 수정: 같은 줄을 고침. 글 검사는 서버가 처음 쓸 때와 똑같이 다시 함. 신고·관리자로 숨겨진 소원은 못 고침
// - 삭제: 신고 이력이 있으면 "기록은 보관돼요"를 지우기 전에 알려 줌 (지운 뒤가 아니라)
import { useId, useState, useTransition } from "react";
import { deleteWishAction, editWishAction } from "@/app/wishActions";
import { countChars, formatWishTime } from "@/lib/wishes/lanternColors";
import { forgetMine } from "@/lib/wishes/myWishes";
import { MAX_WISH_LENGTH, type LanternPlace } from "@/lib/wishes/rules";
import type { MyWish, PublicWish } from "@/lib/wishes/types";
import { emitWishHidden, emitWishUpdated } from "@/lib/wishes/wishEvents";

type Mode = "view" | "edit" | "confirm";

interface OwnWishControlsProps {
  wishId: number;
  createdAt: string;
  place: LanternPlace;
  /** 서버에서 확인한 내 소원 (불러오는 중·실패면 null) */
  own: MyWish | null;
  loading: boolean;
  onEdited: (wish: PublicWish, message: string) => void;
  onDeleted: () => void;
  onError: (message: string) => void;
}

const subButton = "rounded-2xl bg-white/10 py-3 text-sm font-semibold transition hover:bg-white/20 disabled:opacity-40";

export default function OwnWishControls({
  wishId,
  createdAt,
  place,
  own,
  loading,
  onEdited,
  onDeleted,
  onError,
}: OwnWishControlsProps): React.ReactNode {
  const [mode, setMode] = useState<Mode>("view");
  const [draft, setDraft] = useState<string>("");
  const [pending, startTransition] = useTransition();
  const draftId = useId();
  const length = countChars(draft);
  const tooLong = length > MAX_WISH_LENGTH;
  const canEdit = own !== null && !own.hidden;

  const startEdit = (): void => {
    if (!own) return;
    setDraft(own.message);
    setMode("edit");
  };

  const save = (): void => {
    startTransition(async (): Promise<void> => {
      const result = await editWishAction(wishId, draft);
      if (result.status === "edited") {
        emitWishUpdated(result.wish);
        onEdited(result.wish, result.message);
        setMode("view");
      } else {
        onError(result.message);
      }
    });
  };

  const remove = (): void => {
    startTransition(async (): Promise<void> => {
      const result = await deleteWishAction(wishId);
      if (result.status === "deleted") {
        forgetMine(wishId);
        emitWishHidden(wishId);
        onDeleted();
      } else {
        onError(result.message);
        setMode("view");
      }
    });
  };

  if (mode === "edit") {
    return (
      <div className="space-y-2">
        <label htmlFor={draftId} className="sr-only">
          소원 고치기
        </label>
        {/* 16px(text-base) 미만이면 아이폰이 화면을 확대함 */}
        <textarea
          id={draftId}
          value={draft}
          onChange={(e): void => setDraft(e.target.value)}
          rows={2}
          className="w-full resize-none rounded-2xl bg-white/10 px-4 py-3 text-base leading-relaxed outline-none ring-1 ring-white/10 focus:ring-[#ff9d4d]"
        />
        <p className={`text-right text-xs ${tooLong ? "text-[#ffb3a8]" : "text-sub"}`}>
          {length}/{MAX_WISH_LENGTH}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={(): void => setMode("view")} disabled={pending} className={subButton}>
            취소
          </button>
          <button
            type="button"
            onClick={save}
            disabled={pending || tooLong || draft.trim().length === 0}
            className="rounded-2xl bg-[#ff9d4d] py-3 text-sm font-bold text-[#2a1606] transition disabled:opacity-50"
          >
            {pending ? "고치는 중…" : "저장"}
          </button>
        </div>
      </div>
    );
  }

  if (mode === "confirm") {
    return (
      <div className="space-y-2">
        <p className="h-5 text-center text-sm leading-5">이 소원을 지울까요?</p>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={(): void => setMode("view")} disabled={pending} className={subButton}>
            취소
          </button>
          <button
            type="button"
            onClick={remove}
            disabled={pending}
            className="rounded-2xl bg-[#ff8a7a] py-3 text-sm font-bold text-[#2a0f0b] transition hover:bg-[#ff6f5c] disabled:opacity-50"
          >
            {pending ? "지우는 중…" : "지우기"}
          </button>
        </div>
        <p className="text-center text-[11px] leading-4 text-sub">
          {own?.reported
            ? "신고된 적 있는 소원이라 기록은 운영 확인용으로 보관돼요. 하늘과 내 소원에선 사라져요."
            : "지우면 되돌릴 수 없어요."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="h-5 text-center text-xs leading-5 text-sub">
        {own?.hidden ? "숨겨진 소원이라 고칠 수 없어요" : `${formatWishTime(createdAt)}에 ${place === "river" ? "띄운" : "날린"} 소원`}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={startEdit} disabled={loading || !canEdit} className={subButton}>
          {loading ? "확인 중…" : "수정"}
        </button>
        <button
          type="button"
          onClick={(): void => setMode("confirm")}
          disabled={loading}
          className={`${subButton} hover:bg-[#ff8a7a]/25 hover:text-[#ffb3a8] hover:ring-1 hover:ring-[#ff8a7a]/60`}
        >
          삭제
        </button>
      </div>
    </div>
  );
}
