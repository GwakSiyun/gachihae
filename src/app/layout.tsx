import type { Metadata, Viewport } from "next";
import SiteAnalytics from "@/components/SiteAnalytics";
import "./globals.css";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const TITLE = "같이해맞이 — 새해 소원 등불 날리기 · 온라인 해맞이";
const DESCRIPTION =
  "새해 소원을 적어 소원 등불로 날려 보세요. 새벽 언덕에서 다른 사람들의 소원 등불도 함께 보고, 1월 1일엔 온라인 해맞이로 같이 해 뜨는 걸 봐요. 로그인 없이 익명으로.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: ["새해 소원", "소원 등불", "소원 등불 날리기", "온라인 해맞이", "2027 해맞이", "새해 소원 빌기", "같이해맞이"],
  // ?from=instagram 같은 주소가 따로 수집되지 않게 대표 주소 지정
  alternates: { canonical: "/" },
  // 네이버 서치어드바이저 소유 확인 자리 — 배포 주소 확정 후 받은 값으로 채운다 (지금은 비워 둠)
  // verification: { other: { "naver-site-verification": "" } },
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE_NAME,
    locale: "ko_KR",
    title: "새해 소원, 등불로 같이 날려요 — 같이해맞이",
    description: "소원을 적어 등불로 날리고, 다른 사람들 등불도 같이 봐요. 1월 1일엔 같이 해맞이.",
  },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0b1530",
  width: "device-width",
  initialScale: 1,
  // 노치 영역까지 장면을 채움 (글자는 safe-area 안쪽에 둔다)
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">): React.ReactNode {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="h-full">
        {children}
        <SiteAnalytics />
      </body>
    </html>
  );
}
