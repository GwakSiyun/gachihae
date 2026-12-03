"use client";

// 강 소원등 — 강물을 따라 천천히 흘러가는 작은 등불 (서버 목록 + 방금 띄운 내 등불).
// 몸통·받침·누르는 영역을 각각 인스턴싱으로 한 번에 그림. 자리는 매 프레임 riverLanternPose 로 옮긴다.
// 누르면 소원 카드 (보이지 않는 큰 공으로 폰에서도 누르기 쉽게). 숨기기·고치기 알림은 하늘 등불과 같게 받는다.
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Color, Object3D, Vector3, type InstancedMesh } from "three";
import { readHidden } from "@/lib/wishes/hiddenWishes";
import { LANTERN_COLOR_INFO } from "@/lib/wishes/lanternColors";
import type { PublicWish } from "@/lib/wishes/types";
import { emitWishOpen, onWishHidden, onWishSent, onWishUpdated } from "@/lib/wishes/wishEvents";
import {
  RIVER_TOTAL,
  SPAWN_GROW_SECONDS,
  VILLAGE_RANGE,
  WATER_Y,
  riverLanternPose,
  riverPointAt,
  riverSeedFor,
  riverSeedFromSign,
  visibleRange,
  type RiverLanternSeed,
  type RiverRange,
} from "./riverLanternLayout";

interface RiverItem {
  wish: PublicWish;
  seed: RiverLanternSeed;
  /** 방금 띄운 등불이 나타난 시각(장면 시계) — 이때부터 작게 시작해 커짐 */
  bornAt?: number;
}

const colorOf = (id: string): Color => new Color(LANTERN_COLOR_INFO.find((c) => c.id === id)?.hex ?? "#ffb25e");
const HIT_RADIUS = 0.55;
/** 화면 끝 바로 바깥 여유 (m) — 등불이 화면 밖에서 다 큰 크기로 들어오게 (카메라 좌우 흔들림 0.15 포함) */
const EDGE_MARGIN = 0.9;

export default function RiverLanterns({ wishes }: { wishes: PublicWish[] }): React.ReactNode {
  const getState = useThree((s) => s.get);
  // 지금 화면에 보이는 강 구간 — 화면 크기가 바뀌면 카메라로 다시 계산 (오른쪽 끝에서 나가면 바로 왼쪽 끝에서 들어오게)
  const range = useRef<RiverRange>(VILLAGE_RANGE);
  const rangeKey = useRef<string>("");
  const [extra, setExtra] = useState<RiverItem[]>([]);
  const [hidden, setHidden] = useState<ReadonlySet<number>>(() => new Set(readHidden()));
  const [edited, setEdited] = useState<ReadonlyMap<number, PublicWish>>(() => new Map());

  useEffect((): (() => void) => {
    const offs = [
      onWishHidden((id): void => setHidden((prev) => new Set([...prev, id]))),
      onWishUpdated((wish): void => setEdited((prev) => new Map(prev).set(wish.id, wish))),
      onWishSent((wish): void => {
        if (wish.place !== "river") return;
        // 방금 띄운 내 등불은 강가 팻말 앞에서 출발
        const now = getState().clock.elapsedTime;
        const seed = riverSeedFromSign(wish.id, now, range.current);
        setExtra((prev) => (prev.some((i) => i.wish.id === wish.id) ? prev : [{ wish, seed, bornAt: now }, ...prev]));
      }),
    ];
    return (): void => offs.forEach((off) => off());
  }, [getState]);

  const items = useMemo((): RiverItem[] => {
    const seen = new Set<number>();
    const all: RiverItem[] = [];
    for (const item of [...extra, ...wishes.map((wish): RiverItem => ({ wish, seed: riverSeedFor(wish.id) }))]) {
      const wish = edited.get(item.wish.id) ?? item.wish;
      if (wish.id <= 0 || seen.has(wish.id) || wish.place !== "river" || hidden.has(wish.id)) continue;
      seen.add(wish.id);
      all.push({ wish, seed: item.seed, bornAt: item.bornAt });
    }
    return all;
  }, [wishes, extra, hidden, edited]);

  const bodies = useRef<InstancedMesh>(null);
  const bases = useRef<InstancedMesh>(null);
  const hits = useRef<InstancedMesh>(null);

  // 색은 목록이 바뀔 때만
  useLayoutEffect((): void => {
    items.forEach((item, i) => bodies.current?.setColorAt(i, colorOf(item.wish.color)));
    if (bodies.current?.instanceColor) bodies.current.instanceColor.needsUpdate = true;
  }, [items]);

  const dummy = useMemo(() => new Object3D(), []);
  const probe = useMemo(() => new Vector3(), []);
  useFrame(({ clock, camera, size }): void => {
    // 화면 크기(·화각)가 바뀔 때만 다시 계산 — 카메라는 매 프레임 살짝 흔들려서, 위치로 판단하면 구간이 계속 바뀌어
    // 등불이 앞뒤로 튀고 멈칫거렸다
    const fov = "fov" in camera ? camera.fov : 0;
    const key = `${size.width}x${size.height}:${fov.toFixed(1)}`;
    if (key !== rangeKey.current) {
      rangeKey.current = key;
      camera.updateMatrixWorld();
      const samples: { s: number; visible: boolean }[] = [];
      for (let s = 0; s <= RIVER_TOTAL; s += 0.25) {
        const p = riverPointAt(s);
        probe.set(p.x, WATER_Y, p.z).project(camera);
        samples.push({ s, visible: Math.abs(probe.x) <= 1 && Math.abs(probe.y) <= 1 && probe.z < 1 });
      }
      range.current = visibleRange(samples, EDGE_MARGIN);
    }
    const t = clock.elapsedTime;
    items.forEach((item, i) => {
      const p = riverLanternPose(item.seed, t, range.current);
      // 방금 띄운 등불은 작게 시작해 부드럽게 커짐 (툭 나타나지 않게)
      const g = item.bornAt === undefined ? 1 : Math.min(1, Math.max(0, (t - item.bornAt) / SPAWN_GROW_SECONDS));
      const scale = p.scale * g * g * (3 - 2 * g);
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.rotationY, 0);
      dummy.scale.setScalar(Math.max(0.001, scale));
      dummy.updateMatrix();
      bases.current?.setMatrixAt(i, dummy.matrix);
      dummy.position.y = p.y + 0.16 * scale;
      dummy.updateMatrix();
      bodies.current?.setMatrixAt(i, dummy.matrix);
      hits.current?.setMatrixAt(i, dummy.matrix);
    });
    for (const mesh of [bases.current, bodies.current, hits.current]) if (mesh) mesh.instanceMatrix.needsUpdate = true;
  });

  const open = (e: ThreeEvent<MouseEvent>): void => {
    const item = e.instanceId === undefined ? undefined : items[e.instanceId];
    if (!item) return;
    e.stopPropagation();
    emitWishOpen(item.wish);
  };

  const count = items.length;
  if (count === 0) return null;
  return (
    <group>
      {/* 연꽃잎 같은 받침 */}
      <instancedMesh key={`b${count}`} ref={bases} args={[undefined, undefined, count]} frustumCulled={false}>
        <cylinderGeometry args={[0.24, 0.18, 0.06, 8]} />
        <meshLambertMaterial color="#f6efe2" emissive="#f6efe2" emissiveIntensity={0.25} />
      </instancedMesh>
      {/* 빛나는 등 몸통 (소원 색) */}
      <instancedMesh key={`l${count}`} ref={bodies} args={[undefined, undefined, count]} frustumCulled={false}>
        <cylinderGeometry args={[0.12, 0.14, 0.22, 8]} />
        <meshBasicMaterial color="#ffffff" />
      </instancedMesh>
      {/* 누르는 영역 (안 보임) — 작은 등불도 폰에서 누르기 쉽게 */}
      <instancedMesh key={`h${count}`} ref={hits} args={[undefined, undefined, count]} frustumCulled={false} onClick={open}>
        <sphereGeometry args={[HIT_RADIUS, 8, 6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </instancedMesh>
    </group>
  );
}
