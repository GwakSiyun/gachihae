"use client";

// 마을 바닥 — 눈 덮인 땅(마을 밖은 언덕) + 가운데 돌 광장. 전부 기본 도형, 외부 파일 없음
// 성능: 바닥 한 장(각진 면) + 광장 2개 메시, 그림자 없음
import { useMemo } from "react";
import { BufferGeometry, PlaneGeometry } from "three";
import { PLAZA, groundHeight } from "./ground";
import { PALETTE } from "./palette";

const SNOW = PALETTE.snowShade;
// 광장은 밝은 돌 + 눈 (예전 짙은 돌색은 넓은 눈밭 위에서 구멍처럼 보였다)
const PAVING = PALETTE.paving;
const PAVING_INNER = PALETTE.pavingInner;
const STONE_EDGE = PALETTE.stoneDark;
const SNOW_PATCH = PALETTE.snow;

export default function VillageGround(): React.ReactNode {
  const geometry = useMemo((): BufferGeometry => {
    const g = new PlaneGeometry(110, 110, 40, 40);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, -8);
    const pos = g.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, groundHeight(pos.getX(i), pos.getZ(i)) - 0.02);
    }
    const flat = g.toNonIndexed();
    flat.computeVertexNormals();
    g.dispose();
    return flat;
  }, []);

  return (
    <>
      <mesh geometry={geometry}>
        <meshLambertMaterial color={SNOW} flatShading />
      </mesh>
      {/* 돌 광장: 테두리 돌 + 밝은 바닥돌 + 안쪽 고리 + 눈 쌓인 가운데 */}
      <mesh position={[PLAZA.center[0], 0.04, PLAZA.center[1]]}>
        <cylinderGeometry args={[PLAZA.radius + 0.25, PLAZA.radius + 0.35, 0.08, 24]} />
        <meshLambertMaterial color={STONE_EDGE} flatShading />
      </mesh>
      <mesh position={[PLAZA.center[0], 0.06, PLAZA.center[1]]}>
        <cylinderGeometry args={[PLAZA.radius, PLAZA.radius, 0.08, 24]} />
        <meshLambertMaterial color={PAVING} flatShading />
      </mesh>
      <mesh position={[PLAZA.center[0], 0.105, PLAZA.center[1]]}>
        <cylinderGeometry args={[PLAZA.radius * 0.62, PLAZA.radius * 0.62, 0.01, 24]} />
        <meshLambertMaterial color={PAVING_INNER} />
      </mesh>
      <mesh position={[PLAZA.center[0], 0.115, PLAZA.center[1]]}>
        <cylinderGeometry args={[PLAZA.radius * 0.38, PLAZA.radius * 0.42, 0.02, 24]} />
        <meshLambertMaterial color={SNOW_PATCH} />
      </mesh>
    </>
  );
}
