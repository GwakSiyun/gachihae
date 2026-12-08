"use client";

// 포장마차(떡국·만두) — 돌 광장 바로 오른쪽 길거리 포장마차. 주황 천막(눈 덮임) · 쇠 기둥 · 뒤·옆 비닐 벽 ·
// 카운터 위 찜기와 국솥 · 천막 밑 따뜻한 전구. 모델은 앞면이 +x 인 기준으로 만들고 통째로 돌려 -x(광장 쪽)를 보게 한다.
// 광장 → 카운터 앞 돌길과 팻말도 같이 그린다. 크기·자리는 places 의 FOOD_STALL 과 같은 값 (걷기 막힘과 일치).
import { useMemo } from "react";
import { PALETTE } from "./palette";
import { FOOD_SIGN, FOOD_STALL, foodStallPath } from "./places";
import Signpost from "./Signpost";

const C = {
  pole: "#3a3a44",
  wall: "#5b4a42",
  tarp: "#e8742a",
  tarpWhite: "#fff1de",
  counter: "#8a5a3c",
  counterTop: "#b98757",
  inside: "#ffb86b",
  bamboo: "#c99a5b",
  bambooDark: "#8a6338",
  pot: "#3c4048",
  potRim: "#b4bac6",
  bulb: "#ffd27a",
};

const BASE_H = 0.2;
const POLE_H = 2.6;
const PATH_Y = 0.04; // 돌길 판 가운데 높이 (다른 돌길과 같게)
const ROOF_TILT = -0.12; // 앞(+x)이 낮아지는 기울기
const VALANCE_COUNT = 9;

function Valance(): React.ReactNode {
  const { halfDepth: d, halfWidth: w } = FOOD_STALL;
  const step = (w * 2 + 0.4) / VALANCE_COUNT;
  return (
    <>
      {Array.from({ length: VALANCE_COUNT }, (_, i) => (
        <mesh key={i} position={[d + 0.55, BASE_H + POLE_H - 0.12, -w - 0.2 + step * (i + 0.5)]}>
          <boxGeometry args={[0.05, 0.34, step * 0.96]} />
          <meshLambertMaterial color={i % 2 ? C.tarpWhite : C.tarp} />
        </mesh>
      ))}
    </>
  );
}

function Canopy(): React.ReactNode {
  const { halfDepth: d, halfWidth: w } = FOOD_STALL;
  return (
    <group position={[0.2, BASE_H + POLE_H + 0.05, 0]} rotation={[0, 0, ROOF_TILT]}>
      <mesh>
        <boxGeometry args={[d * 2 + 1.1, 0.1, w * 2 + 0.4]} />
        <meshLambertMaterial color={C.tarp} />
      </mesh>
      {/* 천막 위 눈 — 주황 가장자리가 보이게 조금 작게 */}
      <mesh position={[0, 0.09, 0]}>
        <boxGeometry args={[d * 2 + 0.7, 0.09, w * 2 + 0.05]} />
        <meshLambertMaterial color={PALETTE.snow} />
      </mesh>
    </group>
  );
}

function Counter(): React.ReactNode {
  const { halfDepth: d, halfWidth: w, counter } = FOOD_STALL;
  const topY = BASE_H + 1.1;
  return (
    <group>
      <mesh position={[d + counter / 2, BASE_H + 0.55, 0]}>
        <boxGeometry args={[counter, 1.1, w * 2 - 0.3]} />
        <meshLambertMaterial color={C.counter} />
      </mesh>
      <mesh position={[d + counter / 2, topY + 0.03, 0]}>
        <boxGeometry args={[counter + 0.1, 0.07, w * 2 - 0.2]} />
        <meshLambertMaterial color={C.counterTop} />
      </mesh>
      {/* 찜기 (대나무 3단 + 뚜껑) */}
      <group position={[d + counter / 2, topY + 0.07, -0.95]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0, 0.1 + i * 0.2, 0]}>
            <cylinderGeometry args={[0.36, 0.38, 0.19, 18]} />
            <meshLambertMaterial color={i % 2 ? C.bambooDark : C.bamboo} />
          </mesh>
        ))}
        <mesh position={[0, 0.72, 0]}>
          <coneGeometry args={[0.4, 0.2, 18]} />
          <meshLambertMaterial color={C.bamboo} />
        </mesh>
      </group>
      {/* 국솥 (냄비 + 은빛 테두리) */}
      <group position={[d + counter / 2, topY + 0.07, 0.95]}>
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.42, 0.38, 0.5, 18]} />
          <meshLambertMaterial color={C.pot} />
        </mesh>
        <mesh position={[0, 0.51, 0]}>
          <cylinderGeometry args={[0.44, 0.44, 0.05, 18]} />
          <meshLambertMaterial color={C.potRim} />
        </mesh>
      </group>
    </group>
  );
}

export default function FoodStall(): React.ReactNode {
  const [cx, cz] = FOOD_STALL.center;
  const { halfDepth: d, halfWidth: w } = FOOD_STALL;
  const path = useMemo(() => foodStallPath(), []);
  return (
    <>
      <group position={[cx, 0, cz]} rotation={[0, Math.PI, 0]}>
        {/* 기단 */}
        <mesh position={[0, BASE_H / 2, 0]}>
          <boxGeometry args={[d * 2 + 0.3, BASE_H, w * 2 + 0.3]} />
          <meshLambertMaterial color={PALETTE.stone} />
        </mesh>
        {/* 뒤·양옆 비닐 벽 */}
        <mesh position={[-d + 0.1, BASE_H + POLE_H / 2, 0]}>
          <boxGeometry args={[0.08, POLE_H, w * 2]} />
          <meshLambertMaterial color={C.wall} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[0, BASE_H + POLE_H / 2, side * (w - 0.05)]}>
            <boxGeometry args={[d * 2 - 0.2, POLE_H, 0.08]} />
            <meshLambertMaterial color={C.wall} />
          </mesh>
        ))}
        {/* 안쪽 불빛이 비치는 뒷벽 */}
        <mesh position={[-d + 0.16, BASE_H + 1.75, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[w * 2 - 0.8, 1.3]} />
          <meshBasicMaterial color={C.inside} toneMapped={false} />
        </mesh>
        {/* 쇠 기둥 4개 */}
        {[
          [d - 0.1, w - 0.1],
          [d - 0.1, -w + 0.1],
          [-d + 0.1, w - 0.1],
          [-d + 0.1, -w + 0.1],
        ].map(([px, pz]) => (
          <mesh key={`${px},${pz}`} position={[px ?? 0, BASE_H + POLE_H / 2, pz ?? 0]}>
            <boxGeometry args={[0.1, POLE_H, 0.1]} />
            <meshLambertMaterial color={C.pole} />
          </mesh>
        ))}
        <Canopy />
        <Valance />
        <Counter />
        {/* 천막 밑 따뜻한 전구 (줄 + 구슬) */}
        {[-1.5, -0.5, 0.5, 1.5].map((z) => (
          <group key={z} position={[d - 0.3, BASE_H + POLE_H - 0.1, z]}>
            <mesh position={[0, -0.12, 0]}>
              <boxGeometry args={[0.02, 0.24, 0.02]} />
              <meshLambertMaterial color={C.pole} />
            </mesh>
            <mesh position={[0, -0.3, 0]}>
              <sphereGeometry args={[0.11, 10, 8]} />
              <meshBasicMaterial color={C.bulb} toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>
      <mesh position={[path.center[0], PATH_Y, path.center[1]]} rotation={[0, path.rotationY, 0]}>
        <boxGeometry args={[1.5, 0.06, path.length]} />
        <meshLambertMaterial color={PALETTE.path} />
      </mesh>
      <Signpost
        title="포장마차"
        sub="만두·떡국을 만들어 먹어요"
        position={[FOOD_SIGN.position[0], 0, FOOD_SIGN.position[1]]}
        rotationY={FOOD_SIGN.rotationY}
      />
    </>
  );
}
