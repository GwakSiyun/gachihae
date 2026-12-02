"use client";

// 관리자 로그인 폼 — 비밀번호는 Server Action 으로만 보내고 비교도 서버에서 한다
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { adminLoginAction, type AdminLoginState } from "./actions";

const INITIAL: AdminLoginState = { status: "idle" };

function LoginButton(): React.ReactNode {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-2xl bg-[#ff9d4d] py-3 font-bold text-[#2a1606] disabled:opacity-50"
    >
      {pending ? "확인 중…" : "들어가기"}
    </button>
  );
}

export default function AdminLoginForm(): React.ReactNode {
  const [state, action] = useActionState(adminLoginAction, INITIAL);
  return (
    <form action={action} className="mx-auto mt-24 w-full max-w-xs space-y-3">
      <h1 className="text-lg font-bold">관리자</h1>
      <input
        type="password"
        name="password"
        required
        autoComplete="current-password"
        aria-label="비밀번호"
        placeholder="비밀번호"
        className="w-full rounded-2xl bg-white/10 px-4 py-3 outline-none ring-1 ring-white/10 focus:ring-[#ff9d4d]"
      />
      {state.status === "error" && <p className="text-sm text-[#ffb3a8]">{state.message}</p>}
      <LoginButton />
    </form>
  );
}
