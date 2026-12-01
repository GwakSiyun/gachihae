"use client";

// 보신각 — 사진(사용자 콘셉트 이미지)의 종각을 기본 도형으로 옮긴 것. 외부 3D 파일·라이선스 대상 없음.
// 구성: 2단 돌 기단(눈) · 앞 계단 · 난간(눈 모자) · 붉은 기둥 4개(네 모서리) · 단청 띠 · 곡선 기와지붕(추녀 들림, 면마다 눈/기와 색) · 낮은 곡선 용마루+눈 · 범종(BronzeBell.tsx)·당목 · 처마 등 4개(줄로 처마에 매달림) · 계단 앞 석등 2개
// 원점 = 기단 앞 가운데 바닥이 아니라 "건물 중심 바닥". 앞(계단) 쪽이 +z.
// 성능: 반복 부품(기둥·난간 기둥·눈 모자)은 인스턴싱, 진짜 조명 없음(불빛은 Glow 셰이더)
import { useLayoutEffect, useMemo, useRef } from "react";
import { BackSide, Object3D, type InstancedMesh } from "three";
import BronzeBell from "./BronzeBell";
import StoneLantern from "./StoneLantern";
import Glow from "./Glow";
import {
  makeRidgeCapGeometry,
  makeRidgeGeometry,
  makeRoofGeometry,
  makeSnowyRoofGeometry,
  ridgeLength,
  type RidgeShape,
} from "./roofGeometry";
import { BASE_TOP, LAMP_RADIUS, LAMP_TOP_OFFSET, PILLAR_RADIUS, PILLAR_SPOTS, ROOF, ROOF_Y, eaveLamps } from "./pavilionLayout";
import { PALETTE } from "./palette";

const C = {
  snow: PALETTE.snow,
  stone: PALETTE.stone,
  stoneDark: PALETTE.stoneDark,
  roof: "#2c3566",
  ridge: "#454c7c", // 용마루 — 기와보다 조금 밝은 회청색 (실제 보신각 사진처럼 너무 검지 않게)
  pillar: "#a43a2d",
  dancheong: "#3d7a66",
  dancheongRed: "#b4483a",
  wood: "#7a4a33",
  bell: "#d1a54c",
  lamp: "#ffcf7a",
  lampBody: "#c4543b",
};

/** 용마루 곡선 — 길이는 지붕 꼭대기 평평한 구간과 같게 */
// 양 끝 휘어 오름은 0.05 — 거의 평평하고 끝만 살짝 들림 (실제 보신각 용마루처럼)
const RIDGE: RidgeShape = { length: ridgeLength(ROOF), baseHeight: 0.18, rise: 0.05, thickness: 0.3 };

/** 같은 상자를 여러 위치에 — 인스턴싱 (n개여도 한 번에 그림) */
function useInstances(spots: readonly (readonly [number, number, number])[]): React.RefObject<InstancedMesh | null> {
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

function Base(): React.ReactNode {
  const steps = [0, 1, 2, 3, 4];
  const stepH = BASE_TOP / steps.length;
  return (
    <>
      {/* 아래 기단 */}
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[10.4, 1, 8.6]} />
        <meshLambertMaterial color={C.stoneDark} flatShading />
      </mesh>
      <mesh position={[0, 1.03, 0]}>
        <boxGeometry args={[10.5, 0.07, 8.7]} />
        <meshLambertMaterial color={C.snow} />
      </mesh>
      {/* 위 기단 */}
      <mesh position={[0, 1.45, 0]}>
        <boxGeometry args={[8.4, 0.9, 6.8]} />
        <meshLambertMaterial color={C.stone} flatShading />
      </mesh>
      <mesh position={[0, BASE_TOP + 0.03, 0]}>
        <boxGeometry args={[8.5, 0.07, 6.9]} />
        <meshLambertMaterial color={C.snow} />
      </mesh>
      {/* 앞 계단 (아래가 가장 앞으로) + 디딤돌마다 눈 */}
      {steps.map((i) => {
        const top = stepH * (i + 1);
        const z = 3.4 + (steps.length - i - 0.5) * 0.5;
        return (
          <group key={i}>
            <mesh position={[0, top / 2, z]}>
              <boxGeometry args={[3.2, top, 0.5]} />
              <meshLambertMaterial color={C.stone} flatShading />
            </mesh>
            <mesh position={[0, top + 0.03, z]}>
              <boxGeometry args={[3.2, 0.06, 0.5]} />
              <meshLambertMaterial color={C.snow} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}

/** 마루 둘레 난간 — 계단 쪽은 비움 */
function Railing(): React.ReactNode {
  const posts = useMemo((): [number, number, number][] => {
    const out: [number, number, number][] = [];
    const hx = 4.0;
    const hz = 3.25;
    for (let x = -hx; x <= hx + 0.01; x += 1) {
      out.push([x, BASE_TOP + 0.35, -hz]);
      if (Math.abs(x) > 1.7) out.push([x, BASE_TOP + 0.35, hz]);
    }
    for (let z = -hz + 1; z < hz - 0.01; z += 1.08) {
      out.push([-hx, BASE_TOP + 0.35, z], [hx, BASE_TOP + 0.35, z]);
    }
    return out;
  }, []);
  const caps = useMemo(() => posts.map(([x, y, z]): [number, number, number] => [x, y + 0.36, z]), [posts]);
  const postRef = useInstances(posts);
  const capRef = useInstances(caps);
  const railY = BASE_TOP + 0.5;
  return (
    <>
      <instancedMesh ref={postRef} args={[undefined, undefined, posts.length]}>
        <boxGeometry args={[0.16, 0.7, 0.16]} />
        <meshLambertMaterial color={C.wood} />
      </instancedMesh>
      <instancedMesh ref={capRef} args={[undefined, undefined, caps.length]}>
        <boxGeometry args={[0.24, 0.1, 0.24]} />
        <meshLambertMaterial color={C.snow} />
      </instancedMesh>
      {/* 가로대: 뒤·양옆 + 앞은 계단 양쪽으로 나눔 */}
      <mesh position={[0, railY, -3.25]}>
        <boxGeometry args={[8, 0.1, 0.1]} />
        <meshLambertMaterial color={C.wood} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 4, railY, 0]}>
            <boxGeometry args={[0.1, 0.1, 6.5]} />
            <meshLambertMaterial color={C.wood} />
          </mesh>
          <mesh position={[s * 2.85, railY, 3.25]}>
            <boxGeometry args={[2.3, 0.1, 0.1]} />
            <meshLambertMaterial color={C.wood} />
          </mesh>
        </group>
      ))}
    </>
  );
}

function PillarsAndFrame(): React.ReactNode {
  const pillarH = ROOF_Y - BASE_TOP - 0.25;
  const pillars = useMemo((): [number, number, number][] => {
    const out: [number, number, number][] = [];
    // 네 모서리에만 (가운데가 트여 종이 잘 보이게)
    for (const [x, z] of PILLAR_SPOTS) out.push([x, BASE_TOP + pillarH / 2, z]);
    return out;
  }, [pillarH]);
  const ref = useInstances(pillars);
  const frameY = ROOF_Y - 0.2;
  return (
    <>
      <instancedMesh ref={ref} args={[undefined, undefined, pillars.length]}>
        <cylinderGeometry args={[PILLAR_RADIUS - 0.03, PILLAR_RADIUS, pillarH, 10]} />
        <meshLambertMaterial color={C.pillar} />
      </instancedMesh>
      {/* 단청 띠: 초록 도리 + 붉은 선 */}
      {[-2.1, 2.1].map((z) => (
        <group key={z}>
          <mesh position={[0, frameY, z]}>
            <boxGeometry args={[6.4, 0.34, 0.34]} />
            <meshLambertMaterial color={C.dancheong} />
          </mesh>
          <mesh position={[0, frameY - 0.22, z]}>
            <boxGeometry args={[6.2, 0.08, 0.3]} />
            <meshLambertMaterial color={C.dancheongRed} />
          </mesh>
        </group>
      ))}
      {[-2.9, 2.9].map((x) => (
        <mesh key={x} position={[x, frameY, 0]}>
          <boxGeometry args={[0.34, 0.34, 4.5]} />
          <meshLambertMaterial color={C.dancheong} />
        </mesh>
      ))}
      {/* 종을 거는 들보 */}
      <mesh position={[0, frameY, 0]}>
        <boxGeometry args={[6, 0.3, 0.3]} />
        <meshLambertMaterial color={C.dancheong} />
      </mesh>
    </>
  );
}

function Roof(): React.ReactNode {
  // 한 장의 곡면에 면마다 눈/기와 색 — 처마 둘레만 기와 띠가 보임 (겹친 판이 서로 뚫고 나오지 않음)
  const surface = useMemo(() => makeSnowyRoofGeometry(ROOF, 14, 0.8, C.snow, C.roof), []);
  const underside = useMemo(() => makeRoofGeometry(ROOF, 14), []);
  const ridge = useMemo(() => makeRidgeGeometry(RIDGE), []);
  const ridgeSnow = useMemo(() => makeRidgeCapGeometry(RIDGE, 0.07), []);
  const ridgeBase = ROOF_Y + ROOF.height - 0.04; // 바닥을 지붕 꼭대기에 살짝 묻어 틈이 안 보이게
  return (
    <group>
      <mesh geometry={surface} position={[0, ROOF_Y, 0]}>
        <meshLambertMaterial vertexColors flatShading />
      </mesh>
      {/* 처마 밑 단청 초록 — 같은 곡면의 뒷면 */}
      <mesh geometry={underside} position={[0, ROOF_Y - 0.02, 0]}>
        <meshLambertMaterial color={C.dancheong} side={BackSide} />
      </mesh>
      {/* 용마루: 낮게, 양 끝만 살짝 휘어 오름 + 곡선을 따라 얹은 눈 (끝 장식 없음) */}
      <mesh geometry={ridge} position={[0, ridgeBase, 0]}>
        <meshLambertMaterial color={C.ridge} flatShading />
      </mesh>
      <mesh geometry={ridgeSnow} position={[0, ridgeBase, 0]}>
        <meshLambertMaterial color={C.snow} />
      </mesh>
    </group>
  );
}

/** 처마 귀퉁이에 매단 등 4개 + 계단 앞 석등 2개 (색만 밝게 + 빛 번짐) */
function Lamps(): React.ReactNode {
  const hanging = useMemo(() => eaveLamps(), []);
  const stone: [number, number, number][] = [
    [-2.4, 0, 6.3],
    [2.4, 0, 6.3],
  ];
  return (
    <>
      {hanging.map(({ position: [x, y, z], cordLength }) => (
        <group key={`h${x}${z}`} position={[x, y, z]}>
          <mesh>
            <cylinderGeometry args={[LAMP_RADIUS, LAMP_RADIUS, 0.42, 8]} />
            <meshBasicMaterial color={C.lamp} />
          </mesh>
          <mesh position={[0, 0.24, 0]}>
            <cylinderGeometry args={[0.12, LAMP_RADIUS + 0.02, 0.08, 8]} />
            <meshLambertMaterial color={C.lampBody} />
          </mesh>
          <mesh position={[0, -0.25, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.1, 6]} />
            <meshLambertMaterial color={C.lampBody} />
          </mesh>
          {/* 처마 밑까지 이어진 줄 */}
          <mesh position={[0, LAMP_TOP_OFFSET + cordLength / 2, 0]}>
            <cylinderGeometry args={[0.015, 0.015, cordLength, 4]} />
            <meshLambertMaterial color="#2a2340" />
          </mesh>
          <Glow position={[0, 0, 0]} size={1.3} strength={0.75} />
        </group>
      ))}
      {stone.map((spot) => (
        <StoneLantern key={`s${spot[0]}`} position={spot} />
      ))}
    </>
  );
}

export default function BellPavilion({ position = [0, 0, 0] }: { position?: readonly [number, number, number] }): React.ReactNode {
  return (
    <group position={[position[0], position[1], position[2]]}>
      <Base />
      <Railing />
      <PillarsAndFrame />
      <BronzeBell top={ROOF_Y - 0.25} />
      <Roof />
      <Lamps />
    </group>
  );
}
