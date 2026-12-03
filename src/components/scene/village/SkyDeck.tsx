"use client";

// 소원등 날리기 광장 — 돌 축대 위 둥근 광장(눈) + 나무 울타리(기둥·눈 모자·가로대 2줄, 입구는 비움) + 광장 쪽 계단 + 돌 광장에서 오는 돌길(강 위 낮은 돌다리) + 계단 양옆 석등 2개 + 팻말
// 외부 3D 파일 없음. 울타리 기둥·눈 모자는 인스턴싱
import { useLayoutEffect, useMemo, useRef } from "react";
import { Object3D, type InstancedMesh } from "three";
import {
  DECK_SIGN,
  SKY_DECK,
  deckEntranceAngle,
  deckEntranceLanterns,
  deckFencePosts,
  deckFenceRails,
} from "./places";
import { deckPathAroundStream, deckStoneBridge } from "./riverLayout";
import { Stairs } from "./Terrace";
import Signpost from "./Signpost";
import StoneLantern from "./StoneLantern";
import { PALETTE } from "./palette";

const STONE = PALETTE.stone;
const STONE_EDGE = PALETTE.stoneDark;
const PATH = PALETTE.path;
/** 돌길 판 가운데 높이 — 윗면 0.07: 돌 광장 테두리(0.08)·쉼터 밑으로 들어가게 (VillageScene 돌길과 같은 값) */
const PATH_Y = 0.04;
const SNOW = PALETTE.snow;
const WOOD = PALETTE.wood;

const FENCE_COUNT = 18;
const FENCE_GAP = 0.45; // 입구 쪽 비우는 폭(라디안, 한쪽)
const POST_H = 0.7;
/** 가로대 2줄 높이 (광장 윗면 기준) — 보신각 난간처럼 위·아래 */
const RAIL_HEIGHTS = [0.25, 0.55] as const;

function useInstances(
  spots: readonly (readonly [number, number, number])[],
): React.RefObject<InstancedMesh | null> {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect((): void => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new Object3D();
    spots.forEach(([x, y, z], i) => {
      o.position.set(x, y, z);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [spots]);
  return ref;
}

export default function SkyDeck(): React.ReactNode {
  const [cx, cz] = SKY_DECK.center;
  const top = SKY_DECK.height;
  // 돌길은 강 앞뒤 두 토막 + 강 위 낮은 돌다리
  const pathPieces = useMemo(() => deckPathAroundStream(), []);
  const stoneBridge = useMemo(() => deckStoneBridge(), []);
  // 계단: 광장 가장자리(입구 방향)에서 바깥으로 내려감 — 계단의 +z 가 입구 방향을 향하게 회전
  const stairs = useMemo(() => {
    const a = deckEntranceAngle();
    const dx = Math.cos(a);
    const dz = Math.sin(a);
    return {
      position: [
        cx + dx * (SKY_DECK.radius - 0.1),
        0,
        cz + dz * (SKY_DECK.radius - 0.1),
      ] as [number, number, number],
      rotationY: Math.atan2(dx, dz),
    };
  }, [cx, cz]);
  const posts = useMemo(
    () =>
      deckFencePosts(FENCE_COUNT, FENCE_GAP).map(
        ([x, z]): [number, number, number] => [x, top + POST_H / 2, z],
      ),
    [top],
  );
  const caps = useMemo(
    () =>
      posts.map(([x, y, z]): [number, number, number] => [
        x,
        y + POST_H / 2 + 0.04,
        z,
      ]),
    [posts],
  );
  const postRef = useInstances(posts);
  const capRef = useInstances(caps);
  // 가로대: 이웃 기둥 사이를 잇고 입구는 비움. 간격이 모두 같아 한 모양을 돌려서 여러 개 그림(인스턴싱)
  const rails = useMemo(
    () => deckFenceRails(deckFencePosts(FENCE_COUNT, FENCE_GAP)),
    [],
  );
  const railLength = rails[0]?.length ?? 1;
  const lowRailRef = useRef<InstancedMesh>(null);
  const highRailRef = useRef<InstancedMesh>(null);
  useLayoutEffect((): void => {
    const o = new Object3D();
    const meshes: [InstancedMesh | null, number][] = [
      [lowRailRef.current, RAIL_HEIGHTS[0]],
      [highRailRef.current, RAIL_HEIGHTS[1]],
    ];
    for (const [mesh, h] of meshes) {
      if (!mesh) continue;
      rails.forEach((r, i) => {
        o.position.set(r.center[0], top + h, r.center[1]);
        o.rotation.set(0, r.rotationY, 0);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }, [rails, top]);
  const lanterns = useMemo(() => deckEntranceLanterns(), []);

  return (
    <group>
      {/* 돌 광장 → 소원등 광장 돌길 (강 앞뒤 두 토막) */}
      {pathPieces.map((piece) => (
        <mesh
          key={piece.center[0]}
          position={[piece.center[0], PATH_Y, piece.center[1]]}
          rotation={[0, piece.rotationY, 0]}
        >
          <boxGeometry args={[1.5, 0.06, piece.length]} />
          <meshLambertMaterial color={PATH} />
        </mesh>
      ))}
      {/* 강 위 낮은 돌다리: 넓적한 돌판 + 양옆 낮은 돌턱 + 가운데 눈 */}
      <group
        position={[stoneBridge.center[0], 0, stoneBridge.center[1]]}
        rotation={[0, stoneBridge.rotationY, 0]}
      >
        <mesh position={[0, 0.2, 0]}>
          <boxGeometry args={[1.8, 0.3, stoneBridge.length]} />
          <meshLambertMaterial color={STONE} flatShading />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.95, 0.42, 0]}>
            <boxGeometry args={[0.18, 0.2, stoneBridge.length]} />
            <meshLambertMaterial color={STONE_EDGE} />
          </mesh>
        ))}
        <mesh position={[0, 0.37, 0]}>
          <boxGeometry args={[1.1, 0.03, stoneBridge.length - 0.3]} />
          <meshLambertMaterial color={SNOW} />
        </mesh>
      </group>
      {/* 둥근 돌 단: 테두리 + 윗면 눈 */}
      <mesh position={[cx, top / 2, cz]}>
        <cylinderGeometry
          args={[SKY_DECK.radius, SKY_DECK.radius + 0.25, top, 18]}
        />
        <meshLambertMaterial color={STONE_EDGE} flatShading />
      </mesh>
      <mesh position={[cx, top + 0.02, cz]}>
        <cylinderGeometry
          args={[SKY_DECK.radius - 0.05, SKY_DECK.radius - 0.05, 0.05, 18]}
        />
        <meshLambertMaterial color={STONE} flatShading />
      </mesh>
      <mesh position={[cx, top + 0.05, cz]}>
        <cylinderGeometry
          args={[SKY_DECK.radius * 0.55, SKY_DECK.radius * 0.6, 0.03, 18]}
        />
        <meshLambertMaterial color={SNOW} />
      </mesh>
      {/* 광장 쪽 계단 */}
      <group position={stairs.position} rotation={[0, stairs.rotationY, 0]}>
        <Stairs height={top} width={SKY_DECK.stairsWidth} />
      </group>
      {/* 울타리 기둥 + 눈 모자 */}
      <instancedMesh ref={postRef} args={[undefined, undefined, posts.length]}>
        <boxGeometry args={[0.16, POST_H, 0.16]} />
        <meshLambertMaterial color={WOOD} />
      </instancedMesh>
      {/* 가로대 아래·위 2줄 */}
      <instancedMesh
        ref={lowRailRef}
        args={[undefined, undefined, rails.length]}
      >
        <boxGeometry args={[0.08, 0.08, railLength + 0.04]} />
        <meshLambertMaterial color={WOOD} />
      </instancedMesh>
      <instancedMesh
        ref={highRailRef}
        args={[undefined, undefined, rails.length]}
      >
        <boxGeometry args={[0.08, 0.08, railLength + 0.04]} />
        <meshLambertMaterial color={WOOD} />
      </instancedMesh>
      <instancedMesh ref={capRef} args={[undefined, undefined, caps.length]}>
        <boxGeometry args={[0.24, 0.08, 0.24]} />
        <meshLambertMaterial color={SNOW} />
      </instancedMesh>
      {/* 입구 석등 2개 */}
      {lanterns.map(([x, z]) => (
        <StoneLantern key={`${x}${z}`} position={[x, 0, z]} />
      ))}
      <Signpost
        title="소원등 날리기"
        sub="하늘로 소원을 날려 보세요"
        position={[DECK_SIGN.position[0], 0, DECK_SIGN.position[1]]}
        rotationY={DECK_SIGN.rotationY}
      />
    </group>
  );
}
