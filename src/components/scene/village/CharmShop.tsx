"use client";

// 부적 상점 — 돌 광장 바로 왼쪽 작은 한옥 가게. 앞면(+x, 광장 쪽)이 열린 카운터, 처마 밑에 부적 줄과 붉은 등.
// 보신각과 같은 기와지붕 모양(눈 덮임)을 쓰고, 용마루가 앞뒤(z) 방향이 되게 돌려 얹는다.
// 광장 → 카운터 앞 돌길과 "부적 상점" 팻말도 같이 그린다. 크기·자리는 places 의 CHARM_SHOP 과 같은 값 (걷기 막힘과 일치).
import { useMemo } from "react";
import { BackSide } from "three";
import { PALETTE } from "./palette";
import { CHARM_SHOP, CHARM_SIGN, charmShopPath } from "./places";
import { makeRoofGeometry, makeSnowyRoofGeometry, type RoofShape } from "./roofGeometry";
import Signpost from "./Signpost";

const C = {
  wall: "#6b4430",
  wallDark: "#4a2e20",
  post: "#a43a2d",
  counter: "#8a5a3c",
  counterTop: "#b98757",
  inside: "#ffb86b", // 가게 안 따뜻한 불빛 (조명 영향 없이)
  roof: "#2c3566",
  dancheong: "#3d7a66",
  paper: "#c4302b",
  gold: "#e8b84a",
  lamp: "#d9473a",
};

const BASE_H = 0.25; // 돌 기단 높이
const WALL_H = 2.5;
const PATH_Y = 0.04; // 돌길 판 가운데 높이 (다른 돌길과 같게)
const ROOF_SHAPE: RoofShape = {
  width: CHARM_SHOP.halfWidth * 2 + 1.2, // 용마루 방향(돌린 뒤 z)
  depth: CHARM_SHOP.halfDepth * 2 + 1.2,
  height: 1.0,
  ridge: 0.4,
  cornerLift: 0.25,
  curve: 1.6,
};
/** 처마 밑에 매다는 부적 줄 — 가로(z) 위치 */
const CHARM_STRIPS: readonly number[] = [-1.65, -0.55, 0.55, 1.65]; // 부적 종류 4가지(건강·연애·취업·재물)와 같은 개수

function Roof(): React.ReactNode {
  const surface = useMemo(() => makeSnowyRoofGeometry(ROOF_SHAPE, 14, 0.8, PALETTE.snow, C.roof), []);
  const underside = useMemo(() => makeRoofGeometry(ROOF_SHAPE, 14), []);
  return (
    <group position={[0, BASE_H + WALL_H, 0]} rotation={[0, Math.PI / 2, 0]}>
      <mesh geometry={surface}>
        <meshLambertMaterial vertexColors flatShading />
      </mesh>
      <mesh geometry={underside} position={[0, -0.02, 0]}>
        <meshLambertMaterial color={C.dancheong} side={BackSide} />
      </mesh>
    </group>
  );
}

/** 앞면 열린 가게 안쪽 + 카운터 + 부적 줄 + 붉은 등 */
function Front(): React.ReactNode {
  const { halfDepth: d, halfWidth: w, counter } = CHARM_SHOP;
  const frontX = d - 0.1; // 몸통 앞면
  return (
    <group>
      {/* 열린 앞면 — 따뜻하게 빛나는 안쪽 */}
      <mesh position={[frontX + 0.02, BASE_H + 1.55, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[w * 2 - 0.9, 1.5]} />
        <meshBasicMaterial color={C.inside} toneMapped={false} />
      </mesh>
      {/* 앞면 기둥 4개 (양 끝 + 가운데 두 칸) */}
      {[-w + 0.25, -w / 3, w / 3, w - 0.25].map((z) => (
        <mesh key={z} position={[frontX + 0.05, BASE_H + WALL_H / 2, z]}>
          <boxGeometry args={[0.2, WALL_H, 0.2]} />
          <meshLambertMaterial color={C.post} />
        </mesh>
      ))}
      {/* 카운터 */}
      <mesh position={[d + counter / 2, BASE_H + 0.5, 0]}>
        <boxGeometry args={[counter, 1.0, w * 2 - 0.5]} />
        <meshLambertMaterial color={C.counter} />
      </mesh>
      <mesh position={[d + counter / 2, BASE_H + 1.03, 0]}>
        <boxGeometry args={[counter + 0.1, 0.07, w * 2 - 0.4]} />
        <meshLambertMaterial color={C.counterTop} />
      </mesh>
      {/* 카운터 위 눈 한 줄 */}
      <mesh position={[d + counter / 2, BASE_H + 1.1, 0]}>
        <boxGeometry args={[counter + 0.05, 0.05, w * 2 - 0.5]} />
        <meshLambertMaterial color={PALETTE.snow} />
      </mesh>
      {/* 처마 밑 가로 줄 + 부적 (붉은 종이 + 금빛 띠) */}
      <mesh position={[d + 0.25, BASE_H + WALL_H - 0.3, 0]}>
        <boxGeometry args={[0.04, 0.04, w * 2 - 0.3]} />
        <meshLambertMaterial color={C.wallDark} />
      </mesh>
      {CHARM_STRIPS.map((z) => (
        <group key={z} position={[d + 0.25, BASE_H + WALL_H - 0.95, z]}>
          <mesh>
            <boxGeometry args={[0.03, 1.2, 0.55]} />
            <meshBasicMaterial color={C.paper} toneMapped={false} />
          </mesh>
          <mesh position={[0.02, 0, 0]}>
            <boxGeometry args={[0.02, 1.0, 0.13]} />
            <meshBasicMaterial color={C.gold} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* 처마 양 끝 붉은 등 */}
      {[-w + 0.1, w - 0.1].map((z) => (
        <mesh key={z} position={[d + 0.45, BASE_H + WALL_H - 0.55, z]}>
          <sphereGeometry args={[0.24, 12, 10]} />
          <meshBasicMaterial color={C.lamp} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

export default function CharmShop(): React.ReactNode {
  const [cx, cz] = CHARM_SHOP.center;
  const path = useMemo(() => charmShopPath(), []);
  const { halfDepth: d, halfWidth: w } = CHARM_SHOP;
  return (
    <>
      <group position={[cx, 0, cz]}>
        {/* 돌 기단 */}
        <mesh position={[0, BASE_H / 2, 0]}>
          <boxGeometry args={[d * 2 + 0.3, BASE_H, w * 2 + 0.3]} />
          <meshLambertMaterial color={PALETTE.stone} />
        </mesh>
        {/* 몸통 (옆·뒤 벽) — 앞면은 열려 안쪽이 보임 */}
        <mesh position={[0, BASE_H + WALL_H / 2, 0]}>
          <boxGeometry args={[d * 2 - 0.2, WALL_H, w * 2 - 0.2]} />
          <meshLambertMaterial color={C.wall} />
        </mesh>
        <Roof />
        <Front />
      </group>
      <mesh position={[path.center[0], PATH_Y, path.center[1]]} rotation={[0, path.rotationY, 0]}>
        <boxGeometry args={[1.5, 0.06, path.length]} />
        <meshLambertMaterial color={PALETTE.path} />
      </mesh>
      <Signpost
        title="부적 상점"
        sub="새해 부적을 받아 가세요"
        position={[CHARM_SIGN.position[0], 0, CHARM_SIGN.position[1]]}
        rotationY={CHARM_SIGN.rotationY}
      />
    </>
  );
}
