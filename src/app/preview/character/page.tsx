import type { Metadata } from "next";
import CharacterPreviewLoader from "@/components/scene/preview/CharacterPreviewLoader";

// v2 캐릭터(남/여 한복) 확인용 미리보기 — 검색에 안 잡히게 noindex, sitemap 에도 없음. 마을 화면엔 아직 안 나옴
export const metadata: Metadata = {
  title: "캐릭터 미리보기 — 같이해맞이",
  robots: { index: false, follow: false },
};

export default function CharacterPreviewPage(): React.ReactNode {
  return (
    <main className="sky-fallback relative h-dvh w-full overflow-hidden">
      <CharacterPreviewLoader />
      <p className="pointer-events-none absolute inset-x-0 top-0 px-6 pt-[max(env(safe-area-inset-top),1rem)] text-center text-xs text-sub">
        캐릭터 미리보기 · 끌어서 돌려 보기 · 두 손가락으로 확대
      </p>
    </main>
  );
}
