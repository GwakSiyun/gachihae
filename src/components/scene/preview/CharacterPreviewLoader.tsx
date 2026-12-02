"use client";

// 3D 코드는 dynamic import 로 분리 (ssr:false 는 client 컴포넌트에서만 가능)
import dynamic from "next/dynamic";

const CharacterPreviewScene = dynamic(() => import("./CharacterPreviewScene"), { ssr: false, loading: () => null });

export default function CharacterPreviewLoader(): React.ReactNode {
  return <CharacterPreviewScene />;
}
