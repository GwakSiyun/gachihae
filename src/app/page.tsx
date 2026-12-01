import SceneLoader from "@/components/scene/SceneLoader";
import WishComposer from "@/components/wish/WishComposer";

// Server Component — 글자(제목)는 서버에서 렌더, 3D 장면·소원 쓰기만 client 잎사귀
export default function Home(): React.ReactNode {
  return (
    <main className="sky-fallback relative h-dvh w-full overflow-hidden">
      <SceneLoader />

      <header className="pointer-events-none absolute inset-x-0 top-0 px-6 pt-[max(env(safe-area-inset-top),1.5rem)] text-center">
        <h1 className="text-3xl font-bold tracking-tight drop-shadow">같이해맞이</h1>
        <p className="mt-1 text-sm text-sub">새해 소원 등불 날리기 · 온라인 해맞이</p>
      </header>

      <WishComposer />
    </main>
  );
}
