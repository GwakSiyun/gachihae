import FeedbackButton from "@/components/FeedbackButton";
import LoadingScreen from "@/components/LoadingScreen";
import MusicToggle from "@/components/MusicToggle";
import Joystick from "@/components/player/Joystick";
import ProximityActions from "@/components/player/ProximityActions";
import SceneLoader from "@/components/scene/SceneLoader";
import Minimap from "@/components/player/Minimap";
import MyWishes from "@/components/wish/MyWishes";
import WishCard from "@/components/wish/WishCard";
import WishComposer from "@/components/wish/WishComposer";
import { listVisibleWishes } from "@/lib/wishes/repository";
import type { LanternPlace } from "@/lib/wishes/rules";
import type { PublicWish } from "@/lib/wishes/types";

/**
 * 하늘(날리기)·강(띄우기)에 띄울 최근 소원 (서버에서 읽어 3D 장면에 props 로 넘김 — 브라우저는 DB 에 닿지 않음).
 * listVisibleWishes 는 1분 단위 캐시 + 새 소원 때 바로 갱신. 비공개 소원은 글 없이 등불만.
 * DB 를 못 읽으면 빈 목록 (가짜 등불을 만들지 않음) — 원인은 서버 로그에 남김
 */
async function visibleWishes(place: LanternPlace): Promise<PublicWish[]> {
  try {
    return await listVisibleWishes(place);
  } catch (error) {
    console.error(`[${place}] 소원 목록을 읽지 못했어요`, error);
    return [];
  }
}

// Server Component — 글자(제목)는 서버에서 렌더, 3D 장면·소원 쓰기만 client 잎사귀
export default async function Home(): Promise<React.ReactNode> {
  const [wishes, riverWishes] = await Promise.all([visibleWishes("sky"), visibleWishes("river")]);
  return (
    <main className="sky-fallback relative h-dvh w-full overflow-hidden">
      <SceneLoader wishes={wishes} riverWishes={riverWishes} />

      {/* 제목은 왼쪽 위에 작게 (콘셉트 이미지처럼) — 가운데 위 하늘은 등불이 보이게 비움 */}
      <header className="pointer-events-none absolute left-0 top-0 pl-[max(env(safe-area-inset-left),1rem)] pt-[max(env(safe-area-inset-top),0.9rem)]">
        <h1 className="text-xl font-bold tracking-tight drop-shadow">같이해맞이</h1>
        <p className="mt-0.5 text-[11px] text-sub drop-shadow">새해 소원 등불 날리기 · 온라인 해맞이</p>
        {/* 제목 아래 [내 소원] — 헤더는 장면 조작을 막지 않게 pointer-events-none, 버튼만 누를 수 있음 */}
        <MyWishes />
        {/* 미니맵 — [내 소원] 아래 (북쪽 보신각이 위) */}
        <Minimap />
      </header>

      {/* 오른쪽 위 [의견 보내기] · 그 아래 배경음악 켜기·끄기 */}
      <FeedbackButton />
      <MusicToggle />

      {/* 폰 조이스틱 (왼쪽 아래, 터치 화면에서만) */}
      <Joystick />

      {/* 가까이 가면 뜨는 버튼 ([소원 날리기] · [소원 띄우기]) */}
      <ProximityActions />

      <WishComposer />
      <WishCard />

      {/* 첫 로딩 화면 — 장면이 실제로 그려지면 사라짐 (맨 위) */}
      <LoadingScreen />
    </main>
  );
}
