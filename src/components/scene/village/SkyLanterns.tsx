"use client";

// 하늘 소원 등불 — 서버에서 받은 최근 소원(최대 50) + 방금 내가 날린 소원.
// 등불마다 고른 색으로 빛나고 제자리에서 천천히 흔들린다. 방금 날린 내 등불은 소원등 광장에서 떠올라 자리를 잡는다.
// 몸통·번짐을 각각 인스턴싱(색은 인스턴스마다) → 등불 수와 상관없이 2번만 그림. 진짜 조명 없음.
// 등불을 누르면(끌기 말고) 화면 기준 가장 가까운 등불의 소원 카드를 연다. "내 화면에서 숨기기"한 등불은 빠진다.
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AddEquation, Color, CustomBlending, Object3D, OneFactor, Vector3, ZeroFactor, type InstancedMesh } from "three";
import { NEW_YEAR_MS, currentSunrise, lanternRelease } from "@/lib/sunrise/sunrise";
import { readHidden } from "@/lib/wishes/hiddenWishes";
import { setLanternHover } from "@/lib/wishes/lanternCursor";
import { isTap, pickNearest, type ScreenPoint } from "@/lib/wishes/pickLantern";
import { LANTERN_COLOR_INFO } from "@/lib/wishes/lanternColors";
import type { PublicWish } from "@/lib/wishes/types";
import { emitWishOpen, onWishHidden, onWishSent, onWishUpdated } from "@/lib/wishes/wishEvents";
import { cameraFovFor, elevationBelowTopDeg } from "./camera";
import { risingPosition, skySlot, topUiOffsetPx, type SkySlot } from "./skyLanternLayout";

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
  // 화면 비율 → 카메라 화각 → 화면 맨 위가 몇 도인지 (등불이 화면 위로 벗어나지 않게 높이 상한)
  const size = useThree((s) => s.size);
  // 폰에선 위쪽 버튼 줄(제목·내 소원·의견 보내기) 밑까지만 — 등불이 버튼 뒤에 겹치지 않게
  const topEdge = elevationBelowTopDeg(
    cameraFovFor(size.width / Math.max(1, size.height)),
    size.height,
    topUiOffsetPx(size.width),
  );
  // 장면은 ssr:false 라 처음부터 브라우저 저장소를 읽을 수 있음
  const [hidden, setHidden] = useState<ReadonlySet<number>>(() => new Set(readHidden()));
  useEffect(
    (): (() => void) =>
      onWishHidden((id): void => {
        setHidden((prev) => new Set([...prev, id]));
      }),
    [],
  );
  // 내가 고친 소원 — 서버 목록이 새로 오기 전에도 카드에 고친 글이 보이게 덮어씀
  const [edited, setEdited] = useState<ReadonlyMap<number, PublicWish>>(() => new Map());
  useEffect(
    (): (() => void) =>
      onWishUpdated((wish): void => {
        setEdited((prev) => new Map(prev).set(wish.id, wish));
      }),
    [],
  );
  const items = useMemo((): SkyItem[] => {
    const seen = new Set<number>();
    const all: SkyItem[] = [];
    for (const original of [...extra, ...wishes]) {
      const w = edited.get(original.id) ?? original;
      if (w.id <= 0 || seen.has(w.id) || w.place !== "sky" || hidden.has(w.id)) continue;
      seen.add(w.id);
      all.push({ wish: w, slot: skySlot(w.id, topEdge) });
    }
    return all;
  }, [wishes, extra, hidden, edited, topEdge]);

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
  // 지금 프레임의 등불 위치 (누른 곳 찾기용)
  const positions = useRef<Map<number, Vector3>>(new Map());
  // 날아가 사라진 등불 — 눌러도 열리지 않게
  const gone = useRef<Set<number>>(new Set());
  useFrame(({ clock }): void => {
    const b = bodies.current;
    const h = halos.current;
    if (!b || !h) return;
    const t = clock.elapsedTime;
    const sunrise = currentSunrise(Date.now());
    const o = scratch.current;
    items.forEach((item, i) => {
      const since = risingSince.current.get(item.wish.id);
      let x = item.slot.x;
      let y = item.slot.y + Math.sin(t * 0.6 + item.slot.phase) * 0.25;
      let z = item.slot.z;
      let glow = 1.6;
      let size = 1;
      // 새해 해가 뜰 때 옛 소원등은 하늘로 날아간다 (새해 이후에 쓴 소원은 그대로)
      if (since === undefined && Date.parse(item.wish.createdAt) < NEW_YEAR_MS) {
        const r = lanternRelease(sunrise, item.slot.phase);
        y += r.rise;
        size = r.scale;
      }
      if (since !== undefined) {
        const p = risingPosition(item.slot, t - since);
        x = p.x;
        y = p.y;
        z = p.z;
        glow = 2.2; // 방금 날린 내 등불은 조금 더 밝게
        if (p.done) risingSince.current.delete(item.wish.id);
      }
      const pos = positions.current.get(item.wish.id) ?? new Vector3();
      pos.set(x, y, z);
      positions.current.set(item.wish.id, pos);
      if (size <= 0) gone.current.add(item.wish.id);
      else gone.current.delete(item.wish.id);
      o.position.set(x, y, z);
      o.rotation.set(0, t * 0.2 + item.slot.phase, 0);
      o.scale.setScalar(size);
      o.updateMatrix();
      b.setMatrixAt(i, o.matrix);
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(glow * size);
      o.updateMatrix();
      h.setMatrixAt(i, o.matrix);
    });
    b.instanceMatrix.needsUpdate = true;
    h.instanceMatrix.needsUpdate = true;
  });

  // 누르기 → 가장 가까운 등불 카드 열기 (끌기·핀치는 무시)
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  useEffect((): (() => void) => {
    const el = gl.domElement;
    let down: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent): void => {
      down = { x: e.clientX, y: e.clientY };
    };
    // 화면 좌표(클라이언트) → 그 근처 등불 id (없으면 null)
    const idAt = (clientX: number, clientY: number): number | null => {
      const rect = el.getBoundingClientRect();
      const v = new Vector3();
      const points: ScreenPoint[] = items.filter((item) => !gone.current.has(item.wish.id)).map((item) => {
        const p = positions.current.get(item.wish.id) ?? new Vector3(item.slot.x, item.slot.y, item.slot.z);
        v.copy(p).project(camera);
        return {
          id: item.wish.id,
          x: ((v.x + 1) / 2) * rect.width,
          y: ((1 - v.y) / 2) * rect.height,
          visible: v.z < 1,
        };
      });
      return pickNearest(points, clientX - rect.left, clientY - rect.top);
    };
    const onUp = (e: PointerEvent): void => {
      if (!down || !isTap(down.x, down.y, e.clientX, e.clientY)) return;
      down = null;
      const id = idAt(e.clientX, e.clientY);
      const hit = items.find((item) => item.wish.id === id);
      if (hit) emitWishOpen(hit.wish);
    };
    // PC 마우스: 등불 위에 올리면 손가락 커서 (누를 수 있다는 표시)
    const onMove = (e: PointerEvent): void => {
      if (e.pointerType !== "mouse") return;
      setLanternHover(el, "sky", idAt(e.clientX, e.clientY) !== null);
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointermove", onMove);
    return (): void => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointermove", onMove);
      setLanternHover(el, "sky", false);
    };
  }, [gl, camera, items]);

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
