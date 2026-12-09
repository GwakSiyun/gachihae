"use client";

import { pickHanbokColor } from "@/components/scene/character/characterLook";
import { saveProfile, useProfile } from "@/lib/player/profile";
import FeedbackButton from "@/components/FeedbackButton";
import LoadingScreen from "@/components/LoadingScreen";
import MusicToggle from "@/components/MusicToggle";
import Joystick from "@/components/player/Joystick";
import EmoteBar from "@/components/player/EmoteBar";
import ProximityActions from "@/components/player/ProximityActions";
import SceneLoader from "@/components/scene/SceneLoader";
import Minimap from "@/components/player/Minimap";
import MyWishes from "@/components/wish/MyWishes";
import WishCard from "@/components/wish/WishCard";
import WishComposer from "@/components/wish/WishComposer";
import CharmShopModal from "@/components/charm/CharmShopModal";
import RealtimeBridge from "@/components/realtime/RealtimeBridge";
import CookingModal from "@/components/cooking/CookingModal";
import Onboarding from "@/components/Onboarding";
import NewYearCountdown from "@/components/NewYearCountdown";
import { type PublicWish } from "@/lib/wishes/types";

// 첫 화면 client 묶음 — 온보딩은 저장된 캐릭터가 없을 때 한 번만 (새로고침해도 다시 안 나옴)
export default function HomeClient({ wishes, riverWishes }: { wishes: PublicWish[]; riverWishes: PublicWish[] }): React.ReactNode {
  const { ready, profile } = useProfile();

  return (
    <>
      <SceneLoader wishes={wishes} riverWishes={riverWishes} />

      {ready && !profile && (
        <Onboarding
          onComplete={({ nickname, gender }): void =>
            // 한복 색은 처음에 랜덤으로 정하고 다음에도 같게
            saveProfile({ nickname: nickname.trim(), gender, colorId: pickHanbokColor(Math.random).id })
          }
        />
      )}

      <NewYearCountdown />

      <header className="pointer-events-none absolute left-0 top-0 pl-[max(env(safe-area-inset-left),1rem)] pt-[max(env(safe-area-inset-top),0.9rem)]">
        <h1 className="text-xl font-bold tracking-tight drop-shadow [text-shadow:0_1px_6px_rgba(0,0,0,0.5)]">같이해맞이</h1>
        <p className="mt-0.5 hidden text-[11px] text-sub drop-shadow sm:block [text-shadow:0_1px_5px_rgba(0,0,0,0.5)]">새해 소원 등불 날리기 · 온라인 해맞이</p>
        <MyWishes />
        <Minimap />
      </header>

      <FeedbackButton />
      <MusicToggle />
      <Joystick />
      <EmoteBar />
      <ProximityActions />

      <WishComposer />
      <WishCard />
      <CharmShopModal />
      <CookingModal />
      <RealtimeBridge />

      <LoadingScreen />
    </>
  );
}
