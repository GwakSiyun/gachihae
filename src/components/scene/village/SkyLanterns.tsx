"use client";

// 하늘 소원 등불 — 서버에서 받은 최근 소원(최대 50) + 방금 내가 날린 소원.
// 등불마다 고른 색으로 빛나고 제자리에서 천천히 흔들린다. 방금 날린 내 등불은 소원등 광장에서 떠올라 자리를 잡는다.
// 몸통·번짐을 각각 인스턴싱(색은 인스턴스마다) → 등불 수와 상관없이 2번만 그림. 진짜 조명 없음.
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AddEquation, Color, CustomBlending, Object3D, OneFactor, ZeroFactor, type InstancedMesh } from "three";
import { LANTERN_COLOR_INFO } from "@/lib/wishes/lanternColors";
import type { PublicWish } from "@/lib/wishes/types";
import { onWishSent } from "@/lib/wishes/wishEvents";
import { risingPosition, skySlot, type SkySlot } from "./skyLanternLayout";

const haloVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vColor;
  void main() {
    vUv = uv;
    vColor = vec3(1.0, 0.7, 0.4);
    #ifdef USE_INSTANCING_COLOR
      vColor = instanceColor;
    #endif
    // 인스턴스 자리에서 카메라를 향해 펼침 (크기는 인스턴스 행렬의 가로 크기)
    float s = length(instanceMatrix[0].xyz);
    vec4 center = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0);
    center.xy += position.xy * s;
    gl_Position = projectionMatrix * center;
  }
`;
const haloFragment = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vColor;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float a = clamp(1.0 - d, 0.0, 1.0);
    gl_FragColor = vec4(vColor * a * a * 0.8, 1.0);
  }
`;

const colorOf = (id: string): Color => new Color(LANTERN_COLOR_INFO.find((c) => c.id === id)?.hex ?? "#ffb25e");

interface SkyItem {
  wish: PublicWish;
  slot: SkySlot;
}

export default function SkyLanterns({ wishes }: { wishes: PublicWish[] }): React.ReactNode {
  const [extra, setExtra] = useState<PublicWish[]>([]);
  const items = useMemo((): SkyItem[] => {
    const seen = new Set<number>();
    const all: SkyItem[] = [];
    for (const w of [...extra, ...wishes]) {
      if (w.id <= 0 || seen.has(w.id) || w.place !== "sky") continue;
      seen.add(w.id);
      all.push({ wish: w, slot: skySlot(w.id) });
    }
    return all;
  }, [wishes, extra]);

  // 방금 날린 내 소원 — 떠오르기 시작한 시각(장면 시계 기준)
  const getState = useThree((s) => s.get);
  const risingSince = useRef<Map<number, number>>(new Map());
  useEffect(
    (): (() => void) =>
      onWishSent((wish): void => {
        risingSince.current.set(wish.id, getState().clock.elapsedTime);
        setExtra((prev) => (prev.some((w) => w.id === wish.id) ? prev : [wish, ...prev]));
      }),
    [getState],
  );

  const bodies = useRef<InstancedMesh>(null);
  const halos = useRef<InstancedMesh>(null);

  // 색은 목록이 바뀔 때만
  useLayoutEffect((): void => {
    items.forEach((item, i) => {
      const c = colorOf(item.wish.color);
      bodies.current?.setColorAt(i, c);
      halos.current?.setColorAt(i, c);
    });
    if (bodies.current?.instanceColor) bodies.current.instanceColor.needsUpdate = true;
    if (halos.current?.instanceColor) halos.current.instanceColor.needsUpdate = true;
  }, [items]);

  const scratch = useRef<Object3D>(new Object3D());
  useFrame(({ clock }): void => {
    const b = bodies.current;
    const h = halos.current;
    if (!b || !h) return;
    const t = clock.elapsedTime;
    const o = scratch.current;
    items.forEach((item, i) => {
      const since = risingSince.current.get(item.wish.id);
      let x = item.slot.x;
      let y = item.slot.y + Math.sin(t * 0.6 + item.slot.phase) * 0.25;
      let z = item.slot.z;
      let glow = 1.6;
      if (since !== undefined) {
        const p = risingPosition(item.slot, t - since);
        x = p.x;
        y = p.y;
        z = p.z;
        glow = 2.2; // 방금 날린 내 등불은 조금 더 밝게
        if (p.done) risingSince.current.delete(item.wish.id);
      }
      o.position.set(x, y, z);
      o.rotation.set(0, t * 0.2 + item.slot.phase, 0);
      o.scale.setScalar(1);
      o.updateMatrix();
      b.setMatrixAt(i, o.matrix);
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(glow);
      o.updateMatrix();
      h.setMatrixAt(i, o.matrix);
    });
    b.instanceMatrix.needsUpdate = true;
    h.instanceMatrix.needsUpdate = true;
  });

  if (items.length === 0) return null;
  return (
    <>
      {/* 몸통: 위가 넓은 종이 등불 */}
      <instancedMesh key={`b${items.length}`} ref={bodies} args={[undefined, undefined, items.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.3, 0.21, 0.5, 8]} />
        <meshBasicMaterial />
      </instancedMesh>
      {/* 번짐: 색만 더하고 투명도는 유지 (투명 배경에서 검은 네모 방지) */}
      <instancedMesh key={`h${items.length}`} ref={halos} args={[undefined, undefined, items.length]} frustumCulled={false} renderOrder={2}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial
          vertexShader={haloVertex}
          fragmentShader={haloFragment}
          blending={CustomBlending}
          blendEquation={AddEquation}
          blendSrc={OneFactor}
          blendDst={OneFactor}
          blendSrcAlpha={ZeroFactor}
          blendDstAlpha={OneFactor}
          transparent
          depthWrite={false}
        />
      </instancedMesh>
    </>
  );
}
