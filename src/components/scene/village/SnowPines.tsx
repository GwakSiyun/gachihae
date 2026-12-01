"use client";

// 눈 덮인 나무 — 콘셉트 이미지처럼 대부분 "둥근 소나무"(뭉게구름 같은 잎 덩어리 + 위에 두툼한 눈), 일부만 뾰족한 전나무.
// (예전엔 전부 원뿔 전나무라 뾰족뾰족해 보였다)
// 둥근 소나무: 짧은 줄기 + 층층이 쌓인 둥근 잎 3층(아래 넓게) + 층마다 두툼한 눈
// 전나무: 줄기 + 원뿔 2층 + 눈 모자
// 자리: decorLayout.GROVES — 무리(숲)로 장면 테두리를 감싸고 가운데 시야는 비움
// 부품별 인스턴싱 — 나무가 몇 그루든 부품 수(12)만큼만 그림. 외부 파일 없음
import { useLayoutEffect, useMemo, useRef } from "react";
import { Object3D, type InstancedMesh } from "three";
import { placeTrees, type TreeSpot } from "./decorLayout";
import { groundHeight } from "./ground";
import { PALETTE } from "./palette";

const LEAF = "#355551";
const LEAF_DARK = "#2c4644";
const TRUNK = "#5a3426";

/** 나무 기준 로컬 위치·크기 (scale 1 기준). sy 는 세로 납작함 */
interface Blob {
  x: number;
  y: number;
  z: number;
  r: number;
  sy: number;
}

// 둥근 소나무: 잎 덩어리 3층을 아래 넓게·위로 좁게 "층층이" 쌓고(가운데 정렬), 층마다 눈을 두툼히 얹음.
// (예전엔 긴 줄기 위 같은 높이에 덩어리 3개를 옆으로 붙여 버섯처럼 보였다)
const ROUND_LEAVES: readonly Blob[] = [
  { x: 0, y: 0.95, z: 0, r: 1.2, sy: 0.5 },
  { x: 0.05, y: 1.65, z: -0.05, r: 0.9, sy: 0.55 },
  { x: -0.05, y: 2.25, z: 0.05, r: 0.58, sy: 0.6 },
];
const ROUND_SNOW: readonly Blob[] = ROUND_LEAVES.map((b) => ({ ...b, y: b.y + b.r * b.sy * 0.55, r: b.r * 0.92, sy: 0.42 }));

function useBlobs(ref: React.RefObject<InstancedMesh | null>, trees: readonly TreeSpot[], blob: Blob): void {
  useLayoutEffect((): void => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new Object3D();
    trees.forEach((t, i) => {
      const cos = Math.cos(t.rotation);
      const sin = Math.sin(t.rotation);
      const lx = (blob.x * cos - blob.z * sin) * t.scale;
      const lz = (blob.x * sin + blob.z * cos) * t.scale;
      o.position.set(t.x + lx, groundHeight(t.x, t.z) + blob.y * t.scale, t.z + lz);
      o.rotation.set(0, t.rotation, 0);
      o.scale.set(blob.r * t.scale, blob.r * blob.sy * t.scale, blob.r * t.scale);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [ref, trees, blob]);
}

/** 줄기·원뿔처럼 나무 중심에 서는 부품 (크기 1 모양을 scale 만 키움) */
function useCentered(ref: React.RefObject<InstancedMesh | null>, trees: readonly TreeSpot[], y: number): void {
  useLayoutEffect((): void => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new Object3D();
    trees.forEach((t, i) => {
      o.position.set(t.x, groundHeight(t.x, t.z) + y * t.scale, t.z);
      o.rotation.set(0, t.rotation, 0);
      o.scale.setScalar(t.scale);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [ref, trees, y]);
}

/** 둥근 덩어리 하나 (잎 또는 눈) — 낮은 다면체를 납작하게 키워 뭉게구름처럼 */
function BlobMesh({ ref, count, color }: { ref: React.Ref<InstancedMesh>; count: number; color: string }): React.ReactNode {
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <icosahedronGeometry args={[1, 1]} />
      <meshLambertMaterial color={color} flatShading />
    </instancedMesh>
  );
}

export default function SnowPines({ seed = 7 }: { seed?: number }): React.ReactNode {
  const trees = useMemo(() => placeTrees(seed), [seed]);
  const round = useMemo(() => trees.filter((t) => t.kind === "round"), [trees]);
  const firs = useMemo(() => trees.filter((t) => t.kind === "fir"), [trees]);

  // 둥근 소나무
  const roundTrunk = useRef<InstancedMesh>(null);
  const leaf0 = useRef<InstancedMesh>(null);
  const leaf1 = useRef<InstancedMesh>(null);
  const leaf2 = useRef<InstancedMesh>(null);
  const snow0 = useRef<InstancedMesh>(null);
  const snow1 = useRef<InstancedMesh>(null);
  const snow2 = useRef<InstancedMesh>(null);
  useCentered(roundTrunk, round, 0.35);
  useBlobs(leaf0, round, ROUND_LEAVES[0] ?? { x: 0, y: 2, z: 0, r: 1, sy: 0.6 });
  useBlobs(leaf1, round, ROUND_LEAVES[1] ?? { x: 0, y: 2, z: 0, r: 1, sy: 0.6 });
  useBlobs(leaf2, round, ROUND_LEAVES[2] ?? { x: 0, y: 2, z: 0, r: 1, sy: 0.6 });
  useBlobs(snow0, round, ROUND_SNOW[0] ?? { x: 0, y: 2, z: 0, r: 1, sy: 0.4 });
  useBlobs(snow1, round, ROUND_SNOW[1] ?? { x: 0, y: 2, z: 0, r: 1, sy: 0.4 });
  useBlobs(snow2, round, ROUND_SNOW[2] ?? { x: 0, y: 2, z: 0, r: 1, sy: 0.4 });

  // 전나무
  const firTrunk = useRef<InstancedMesh>(null);
  const firLow = useRef<InstancedMesh>(null);
  const firHigh = useRef<InstancedMesh>(null);
  const firSnowLow = useRef<InstancedMesh>(null);
  const firSnowHigh = useRef<InstancedMesh>(null);
  useCentered(firTrunk, firs, 0.35);
  useCentered(firLow, firs, 1.1);
  useCentered(firHigh, firs, 1.9);
  useCentered(firSnowLow, firs, 1.35);
  useCentered(firSnowHigh, firs, 2.1);

  const nr = round.length;
  const nf = firs.length;
  return (
    <>
      <instancedMesh ref={roundTrunk} args={[undefined, undefined, nr]}>
        <cylinderGeometry args={[0.16, 0.24, 0.7, 6]} />
        <meshLambertMaterial color={TRUNK} />
      </instancedMesh>
      <BlobMesh ref={leaf0} count={nr} color={LEAF} />
      <BlobMesh ref={leaf1} count={nr} color={LEAF_DARK} />
      <BlobMesh ref={leaf2} count={nr} color={LEAF_DARK} />
      <BlobMesh ref={snow0} count={nr} color={PALETTE.snow} />
      <BlobMesh ref={snow1} count={nr} color={PALETTE.snow} />
      <BlobMesh ref={snow2} count={nr} color={PALETTE.snow} />
      <instancedMesh ref={firTrunk} args={[undefined, undefined, nf]}>
        <cylinderGeometry args={[0.12, 0.17, 0.7, 6]} />
        <meshLambertMaterial color={TRUNK} />
      </instancedMesh>
      <instancedMesh ref={firLow} args={[undefined, undefined, nf]}>
        <coneGeometry args={[1.0, 1.4, 7]} />
        <meshLambertMaterial color={LEAF_DARK} flatShading />
      </instancedMesh>
      <instancedMesh ref={firHigh} args={[undefined, undefined, nf]}>
        <coneGeometry args={[0.7, 1.1, 7]} />
        <meshLambertMaterial color={LEAF} flatShading />
      </instancedMesh>
      <instancedMesh ref={firSnowLow} args={[undefined, undefined, nf]}>
        <coneGeometry args={[0.8, 0.95, 7]} />
        <meshLambertMaterial color={PALETTE.snow} flatShading />
      </instancedMesh>
      <instancedMesh ref={firSnowHigh} args={[undefined, undefined, nf]}>
        <coneGeometry args={[0.55, 0.8, 7]} />
        <meshLambertMaterial color={PALETTE.snow} flatShading />
      </instancedMesh>
    </>
  );
}
