"use client";

// 소원 쓰기 — 화면 아래 [소원 쓰기] 버튼 → 화면 가운데 작성 창(모달) → [하늘로 날리기] 또는 [강에 띄우기]
// 저장은 Server Action(sendWishAction)이 한다. 브라우저는 DB 에 직접 닿지 않음.
// 이 창의 글자 수 안내는 편의용이고, 길이·금지어·개인정보·도배 검사는 서버가 다시 해서 최종 결정한다.
// (금지어 목록은 브라우저로 보내지 않으려고 여기서 검사하지 않음)
// 저장되면 3D 장면에 알려 내 등불이 소원등 광장에서 떠오르거나(하늘) 강가 팻말 앞에서 흘러가고(강),
// 작성 창은 잠깐 결과를 보여 준 뒤 저절로 닫힌다
import { useActionState, useCallback, useEffect, useId, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { sendWishAction, type SendWishState } from "@/app/wishActions";
import { LANTERN_COLOR_INFO, countChars } from "@/lib/wishes/lanternColors";
import { rememberMine } from "@/lib/wishes/myWishes";
import { emitWishSent } from "@/lib/wishes/wishEvents";
import { CloseX } from "./WishCard";
import { MAX_WISH_LENGTH, type LanternColor } from "@/lib/wishes/rules";

const INITIAL: SendWishState = { status: "idle" };

/**
 * [날리기](하늘, 주황) · [띄우기](강, 물빛) — 누른 버튼의 place 값이 폼과 함께 서버로 간다.
 * 어느 쪽을 눌렀는지는 서버가 다시 검사한다 (sky·river 만 허용).
 */
function SubmitButtons({ disabled }: { disabled: boolean }): React.ReactNode {
  const { pending, data } = useFormStatus();
  const sending = pending ? (data?.get("place") === "river" ? "river" : "sky") : null;
  const base = "rounded-2xl py-3.5 text-base font-bold shadow-lg transition active:scale-[0.98] disabled:opacity-50";
  return (
    <div className="grid grid-cols-2 gap-2">
      <button type="submit" name="place" value="sky" disabled={disabled || pending} className={`${base} bg-[#ff9d4d] text-[#2a1606]`}>
        {sending === "sky" ? "날리는 중…" : "하늘로 날리기"}
      </button>
      <button type="submit" name="place" value="river" disabled={disabled || pending} className={`${base} bg-[#7cc7e8] text-[#06222e]`}>
        {sending === "river" ? "띄우는 중…" : "강에 띄우기"}
      </button>
    </div>
  );
}

/** 작성 폼 — 닫았다 다시 열면 key 가 바뀌어 처음 상태로 */
function WishForm({ onClose }: { onClose: () => void }): React.ReactNode {
  const [state, formAction] = useActionState(sendWishAction, INITIAL);
  const [message, setMessage] = useState<string>("");
  const [color, setColor] = useState<LanternColor>("orange");
  const [isPublic, setIsPublic] = useState<boolean>(true);
  const sourceRef = useRef<HTMLInputElement>(null);
  const textareaId = useId();
  const length = countChars(message);
  const tooLong = length > MAX_WISH_LENGTH;

  // 유입 경로(?from=instagram 등)는 브라우저 주소에서 읽어 숨은 칸에 (상태 아님 — DOM 값만)
  useEffect((): void => {
    if (sourceRef.current) sourceRef.current.value = new URLSearchParams(window.location.search).get("from") ?? "";
  }, []);

  // 저장 성공 → 장면에 알림(내 등불 떠오르기) + 1.6초 뒤 창 닫기 (떠오르는 모습을 보게)
  const sentWish = state.status === "sent" ? state.wish : null;
  const announced = useRef<number | null>(null);
  useEffect((): (() => void) | void => {
    if (!sentWish) return;
    if (announced.current !== sentWish.id) {
      announced.current = sentWish.id; // 같은 소원은 한 번만 알림
      rememberMine([sentWish.id]); // 이 기기의 내 소원 (등불 카드에서 [수정][삭제])
      emitWishSent(sentWish);
    }
    const timer = window.setTimeout(onClose, 1600);
    return (): void => window.clearTimeout(timer);
  }, [sentWish, onClose]);

  if (state.status === "sent") {
    return (
      <div className="space-y-4 text-center">
        <p className="text-lg font-bold">{state.wish.place === "river" ? "소원을 강에 띄웠어요" : "소원을 날렸어요"}</p>
        <p className="text-sm text-sub">
          {state.wish.nickname ? <>‘{state.wish.nickname}’ 이름으로 올렸어요.</> : null}
          {state.wish.message === null ? " 비공개라 글은 나만 볼 수 있어요." : null}
        </p>
        <p className="text-xs text-sub">
          {state.wish.place === "river" ? "등불이 강가 팻말 앞에서 흘러가요…" : "등불이 소원등 광장에서 떠올라요…"}
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor={textareaId} className="mb-1.5 block text-sm font-semibold">
          새해 소원
        </label>
        <textarea
          id={textareaId}
          name="message"
          value={message}
          onChange={(e): void => setMessage(e.target.value)}
          rows={2}
          maxLength={120}
          placeholder="올해는 꼭…"
          className="w-full resize-none rounded-xl bg-white/10 px-3.5 py-3 text-base leading-relaxed outline-none ring-1 ring-white/15 placeholder:text-white/40 focus:ring-[#ff9d4d]"
        />
        <p className={`mt-1 text-right text-xs ${tooLong ? "text-[#ff8a7a]" : "text-sub"}`}>
          {length} / {MAX_WISH_LENGTH}
        </p>
      </div>

      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">등불 색</legend>
        <div className="flex gap-2.5">
          {LANTERN_COLOR_INFO.map((c) => (
            <label key={c.id} className="flex flex-col items-center gap-1 text-[11px] text-sub">
              <input
                type="radio"
                name="color"
                value={c.id}
                checked={color === c.id}
                onChange={(): void => setColor(c.id)}
                className="peer sr-only"
              />
              <span
                className="block size-9 rounded-full ring-2 ring-transparent ring-offset-2 ring-offset-[#1c1a33] peer-checked:ring-white peer-focus-visible:ring-white/70"
                style={{ background: c.hex }}
                aria-hidden
              />
              {c.label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">공개</legend>
        <div className="grid grid-cols-2 gap-2 text-sm">
          {[
            { value: "public", label: "모두에게 보이기", on: isPublic },
            { value: "private", label: "나만 보기", on: !isPublic },
          ].map((o) => (
            <label
              key={o.value}
              className={`cursor-pointer rounded-xl px-3 py-2.5 text-center ring-1 ${o.on ? "bg-white/20 ring-white/60" : "bg-white/5 ring-white/15"}`}
            >
              <input
                type="radio"
                name="visibility"
                value={o.value}
                checked={o.on}
                onChange={(): void => setIsPublic(o.value === "public")}
                className="sr-only"
              />
              {o.label}
            </label>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-sub">
          {isPublic ? "등불과 글이 다른 사람 마을에도 보여요." : "등불은 보이지만 글은 나만 볼 수 있어요."}
        </p>
      </fieldset>

      <input ref={sourceRef} type="hidden" name="source" defaultValue="" />
      {/* 봇 막기: 사람에겐 안 보이는 칸 (채워지면 서버가 저장하지 않음) */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        className="absolute -left-[9999px] h-0 w-0 opacity-0"
      />

      {state.status === "error" ? (
        <p role="alert" className="rounded-xl bg-[#ff8a7a]/15 px-3 py-2 text-sm text-[#ffb3a8]">
          {state.message}
        </p>
      ) : null}

      <SubmitButtons disabled={length === 0 || tooLong} />
      <p className="text-center text-[11px] text-sub">로그인 없이 익명으로 올라가요. 전화번호·이메일 같은 개인정보는 적지 마세요.</p>
    </form>
  );
}

export default function WishComposer(): React.ReactNode {
  const [open, setOpen] = useState<boolean>(false);
  const [formKey, setFormKey] = useState<number>(0);
  const titleId = useId();

  const close = useCallback((): void => {
    setOpen(false);
    setFormKey((k) => k + 1);
  }, []);

  return (
    <>
      {!open ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center pb-[max(env(safe-area-inset-bottom),1.25rem)]">
          <button
            type="button"
            onClick={(): void => setOpen(true)}
            className="pointer-events-auto rounded-full bg-[#ff9d4d] px-7 py-3.5 text-base font-bold text-[#2a1606] shadow-[0_6px_24px_rgba(255,157,77,0.45)] transition active:scale-95"
          >
            소원 쓰기
          </button>
        </div>
      ) : (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/45 px-4" onClick={close}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            onClick={(e): void => e.stopPropagation()}
            className="relative max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-3xl bg-[#1c1a33]/95 px-5 py-5 text-ink shadow-2xl ring-1 ring-white/10 backdrop-blur"
          >
            <CloseX onClick={close} />
            <h2 id={titleId} className="mb-3 pr-8 text-lg font-bold">
              소원 등불 날리기
            </h2>
            <WishForm key={formKey} onClose={close} />
          </div>
        </div>
      )}
    </>
  );
}
