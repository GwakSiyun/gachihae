import type { MetadataRoute } from "next";

// 안드로이드 '홈 화면에 추가' 아이콘·이름 (Next.js 파일 규칙 → /manifest.webmanifest)
// 아이폰은 app/apple-icon.png 를 쓴다. 아이콘은 scripts/make-icons.mjs 로 만든다.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "같이해맞이 — 새해 소원 등불 날리기",
    short_name: "같이해맞이",
    description: "새해 소원을 적어 등불로 날리고, 1월 1일엔 같이 해맞이.",
    lang: "ko",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0b1530",
    theme_color: "#0b1530",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
