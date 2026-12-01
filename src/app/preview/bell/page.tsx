import type { Metadata } from "next";
import BellPreviewLoader from "@/components/scene/preview/BellPreviewLoader";

// 보신각 모델 비교용 미리보기 (콘셉트 이미지와 비교) — 검색에 안 잡히게 noindex, sitemap 에도 없음
export const metadata: Metadata = {
  title: "보신각 미리보기 — 같이해맞이",
  robots: { index: false, follow: false },
};

export default function BellPreviewPage(): React.ReactNode {
  return (
    <main className="sky-fallback relative h-dvh w-full overflow-hidden">
      <BellPreviewLoader />
      <p className="pointer-events-none absolute inset-x-0 top-0 px-6 pt-[max(env(safe-area-inset-top),1rem)] text-center text-xs text-sub">
        보신각 모델 미리보기 · 끌어서 돌려 보기 · 두 손가락으로 확대
      </p>
    </main>
  );
}
