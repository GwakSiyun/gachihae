"use client";

// 의견 보내기 — 오른쪽 위 [의견] 버튼 → 화면 가운데 작성 창
// 저장은 Server Action(sendFeedbackAction)이 공용 의견 테이블에 한다 (브라우저는 DB 에 직접 닿지 않음).
// 의견 칸에 쓴 글·연락처·들어온 경로만 보낸다 (소원·닉네임은 안 보냄).
import { useActionState, useId, useState } from "react";
import { useFormStatus } from "react-dom";
import { sendFeedbackAction, type FeedbackState } from "@/app/feedbackAction";
import { detectFeedbackSource } from "@/lib/feedback/feedbackSource";
import { CloseX } from "./wish/WishCard";

const MAX_MESSAGE = 1000;
const MAX_CONTACT = 100;
const INITIAL: FeedbackState = { status: "idle" };
// 16px(text-base) 미만이면 아이폰이 화면을 확대함
const fieldClass =
  "mt-1.5 w-full rounded-2xl bg-white/10 px-4 text-base text-ink outline-none ring-1 ring-white/10 placeholder:text-sub/60 focus:ring-[#ff9d4d]";

function isStandalone(): boolean {
  const nav = window.navigator as Navigator & { standalone?: boolean };
  try {
    return nav.standalone === true || window.matchMedia("(display-mode: standalone)").matches;
  } catch {
    return nav.standalone === true;
  }
}

function SubmitButton(): React.ReactNode {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="mt-3 w-full rounded-2xl bg-[#ff9d4d] py-3.5 text-base font-bold text-[#2a1606] shadow-lg transition active:scale-[0.98] disabled:opacity-50"
    >
      {pending ? "보내는 중…" : "보내기"}
    </button>
  );
}

/** 입력 칸·보내기·완료 문구 — 창을 열 때마다 새로 그려서(key) 지난번 상태가 남지 않게 */
function FeedbackBody(): React.ReactNode {
  const [state, formAction] = useActionState<FeedbackState, FormData>(sendFeedbackAction, INITIAL);

  // 들어온 경로는 보낼 때 브라우저에서 계산해 끼워 넣는다
  function submit(formData: FormData): void {
    formData.set(
      "source",
      detectFeedbackSource({ url: window.location.href, referrer: document.referrer, standalone: isStandalone() }),
    );
    formAction(formData);
  }

  if (state.status === "sent") {
    return (
      <p role="status" className="rounded-2xl bg-white/5 px-4 py-5 text-center text-sm leading-6">
        고마워요! 보내 주신 의견은 꼼꼼히 읽고
        <br />
        다음 업데이트에 반영할게요.
      </p>
    );
  }

  return (
    <form action={submit}>
      <label className="block text-xs text-sub">
        불편했던 점 · 바라는 기능
        <textarea
          name="message"
          required
          maxLength={MAX_MESSAGE}
          rows={4}
          placeholder="예) 등불 색이 더 많았으면 좋겠어요"
          className={`${fieldClass} resize-none py-3 leading-6`}
        />
      </label>
      <label className="mt-3 block text-xs text-sub">
        연락처 <span className="text-sub/70">(선택 · 답장이 필요하면)</span>
        <input name="contact" maxLength={MAX_CONTACT} placeholder="이메일 또는 인스타 아이디" className={`${fieldClass} h-12`} />
      </label>
      {/* 봇 걸러내기용 — 사람에겐 안 보이는 칸 */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      {state.status === "error" && (
        <p role="alert" className="mt-3 rounded-xl bg-[#ff8a7a]/15 px-3 py-2 text-sm text-[#ffb3a8]">
          {state.message}
        </p>
      )}
      <SubmitButton />
      <p className="mt-2 text-center text-[11px] leading-5 text-sub">이 칸에 적은 글과 연락처만 보내져요.</p>
    </form>
  );
}

export default function FeedbackButton(): React.ReactNode {
  const [open, setOpen] = useState<boolean>(false);
  const [round, setRound] = useState<number>(0);
  const titleId = useId();

  const show = (): void => {
    setRound((r) => r + 1);
    setOpen(true);
  };
  const close = (): void => setOpen(false);

  return (
    <>
      <div className="pointer-events-none absolute right-0 top-0 pr-[max(env(safe-area-inset-right),1rem)] pt-[max(env(safe-area-inset-top),0.9rem)]">
        <button
          type="button"
          onClick={show}
          className="pointer-events-auto rounded-full bg-black/30 px-3 py-1.5 text-xs font-semibold text-ink ring-1 ring-white/15 backdrop-blur transition hover:bg-black/45"
        >
          의견 보내기
        </button>
      </div>

      {open && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/45 px-4" onClick={close}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            onClick={(e): void => e.stopPropagation()}
            className="relative max-h-[85dvh] w-full max-w-sm overflow-y-auto rounded-3xl bg-[#1c1a33]/95 px-5 py-5 text-ink shadow-2xl ring-1 ring-white/10 backdrop-blur"
          >
            <CloseX onClick={close} />
            <h2 id={titleId} className="mb-1 pr-8 text-base font-bold">
              의견 보내기
            </h2>
            <p className="mb-3 text-xs text-sub">써 보면서 불편했던 점이나 바라는 기능을 알려 주세요.</p>
            <FeedbackBody key={round} />
          </div>
        </div>
      )}
    </>
  );
}
