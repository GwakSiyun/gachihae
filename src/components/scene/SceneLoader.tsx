"use client";

// 3D 장면(three.js + R3F, 번들 큼)을 dynamic import로 분리 — 첫 화면(제목·CSS 하늘)은 바로 뜨고
// 장면 코드는 뒤에 따로 받는다. ssr:false 는 client 컴포넌트에서만 쓸 수 있어서 이 잎사귀를 둔다.
import dynamic from "next/dynamic";
import type { PublicWish } from "@/lib/wishes/types";

const VillageScene = dynamic(() => import("./VillageScene"), {
  ssr: false,
  // 로딩 중엔 부모의 CSS 그라데이션 하늘이 그대로 보이므로 따로 그리지 않는다
  loading: () => null,
});

export default function SceneLoader({ wishes, riverWishes }: { wishes: PublicWish[]; riverWishes: PublicWish[] }): React.ReactNode {
  return <VillageScene wishes={wishes} riverWishes={riverWishes} />;
}
