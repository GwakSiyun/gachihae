import HomeClient from "@/components/HomeClient";
import { listVisibleWishes } from "@/lib/wishes/repository";
import type { LanternPlace } from "@/lib/wishes/rules";
import type { PublicWish } from "@/lib/wishes/types";

async function visibleWishes(place: LanternPlace): Promise<PublicWish[]> {
  try {
    return await listVisibleWishes(place);
  } catch (error) {
    console.error(`[${place}] 소원 목록을 읽지 못했어요`, error);
    return [];
  }
}

export default async function Home(): Promise<React.ReactNode> {
  const [wishes, riverWishes] = await Promise.all([visibleWishes("sky"), visibleWishes("river")]);
  return (
    <main className="sky-fallback relative h-dvh w-full overflow-hidden">
      <HomeClient wishes={wishes} riverWishes={riverWishes} />
    </main>
  );
}
