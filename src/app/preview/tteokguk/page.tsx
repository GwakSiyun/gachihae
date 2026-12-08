import type { Metadata } from "next";
import CookingGame from "@/components/cooking/CookingGame";

// 떡국 미니 게임 미리보기 — 떡국·만두 가게가 열리기 전까지 여기서 만들며 확인. 검색에 안 잡히게 noindex, sitemap 에도 없음
export const metadata: Metadata = {
  title: "떡국 만들기 미리보기 — 같이해맞이",
  robots: { index: false, follow: false },
};

export default function TteokgukPreviewPage(): React.ReactNode {
  return (
    <main className="sky-fallback relative flex min-h-dvh w-full items-center justify-center px-4 py-6">
      <CookingGame recipe="tteokguk" />
    </main>
  );
}
