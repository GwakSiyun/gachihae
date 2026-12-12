import type { Metadata } from "next";
import { Suspense } from "react";
import { isAdmin } from "@/lib/admin/session";
import { LANTERN_COLOR_INFO, formatWishTime } from "@/lib/wishes/lanternColors";
import { hasWishesDb, listAdminWishes } from "@/lib/wishes/repository";
import type { AdminWish } from "@/lib/wishes/types";
import { adminHideAction, adminLogoutAction, adminRestoreAction } from "./actions";
import AdminLoginForm from "./AdminLoginForm";

// 관리자 화면 — 검색에 안 잡히게 (robots 에서도 막음). 링크도 사이트 어디에도 없다
export const metadata: Metadata = {
  title: "관리자",
  robots: { index: false, follow: false },
};

const HIDDEN_LABEL: Record<NonNullable<AdminWish["hiddenReason"]>, string> = {
  reports: "신고로 숨김",
  admin: "관리자 숨김",
};

function colorHex(color: AdminWish["color"]): string {
  return LANTERN_COLOR_INFO.find((c) => c.id === color)?.hex ?? "#ffb25e";
}

function WishRow({ wish }: { wish: AdminWish }): React.ReactNode {
  const hidden = wish.hiddenReason !== null;
  // 작성자가 지운 소원은 기록만 보관 — 관리자가 다시 보이게 할 수 없음 (작성자 뜻), 버튼 없이 흐리게
  const dimmed = hidden || wish.deletedByAuthor;
  return (
    <li className={`rounded-2xl px-4 py-3 ring-1 ring-white/10 ${dimmed ? "bg-white/[0.03] opacity-70" : "bg-white/[0.07]"}`}>
      <div className="flex items-center gap-2 text-xs text-sub">
        <span className="block size-3 rounded-full" style={{ background: colorHex(wish.color) }} aria-hidden />
        <span>#{wish.id}</span>
        <span>{wish.nickname}</span>
        <span>{formatWishTime(wish.createdAt)}</span>
        {!wish.isPublic && <span className="rounded-full bg-white/10 px-2 py-0.5 text-[#bcd4ff]">🔒 비공개</span>}
        {wish.reportCount > 0 && <span className="text-[#ffb3a8]">신고 {wish.reportCount}</span>}
        {hidden && wish.hiddenReason && <span className="text-[#ffd27a]">{HIDDEN_LABEL[wish.hiddenReason]}</span>}
        {wish.deletedByAuthor && <span className="text-[#ffd27a]">작성자 삭제(신고 이력으로 보관)</span>}
      </div>
      <div className="mt-2 flex items-start justify-between gap-3">
        <p className="min-w-0 flex-1 break-words">
          {wish.message ?? <span className="text-sub">(글 없음)</span>}
        </p>
        {!wish.deletedByAuthor && (
        <form action={hidden ? adminRestoreAction : adminHideAction}>
          <input type="hidden" name="id" value={wish.id} />
          <button
            type="submit"
            className={`shrink-0 rounded-xl px-3 py-1.5 text-sm font-bold ${hidden ? "bg-white/10 text-ink" : "bg-[#ff8a7a]/20 text-[#ffb3a8]"}`}
          >
            {hidden ? "복구" : "숨기기"}
          </button>
        </form>
        )}
      </div>
    </li>
  );
}

async function AdminContent(): Promise<React.ReactNode> {
  if (!(await isAdmin())) return <AdminLoginForm />;
  if (!hasWishesDb()) return <p className="mt-24 text-center text-sub">소원 DB 가 연결되지 않았어요.</p>;

  const wishes = await listAdminWishes();
  const hiddenCount = wishes.filter((w) => w.hiddenReason !== null).length;
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-bold">소원 관리</h1>
        <form action={adminLogoutAction}>
          <button type="submit" className="rounded-xl bg-white/10 px-3 py-1.5 text-sm">
            로그아웃
          </button>
        </form>
      </div>
      <p className="mb-4 text-sm text-sub">
        최근 {wishes.length}개 (신고 많은 순) · 숨김 {hiddenCount}개 · 복구하면 신고 수가 0으로 돌아가요
      </p>
      {wishes.length === 0 ? (
        <p className="text-sub">아직 소원이 없어요.</p>
      ) : (
        <ul className="space-y-2">
          {wishes.map((w) => (
            <WishRow key={w.id} wish={w} />
          ))}
        </ul>
      )}
    </div>
  );
}

export default function AdminPage(): React.ReactNode {
  return (
    <main className="min-h-full px-4 text-ink">
      <Suspense fallback={<p className="mt-24 text-center text-sub">불러오는 중…</p>}>
        <AdminContent />
      </Suspense>
    </main>
  );
}
