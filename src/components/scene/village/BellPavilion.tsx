"use client";

// 보신각 — 사진(사용자 콘셉트 이미지)의 종각을 기본 도형으로 옮긴 것. 외부 3D 파일·라이선스 대상 없음.
// 구성: 2단 돌 기단(눈) · 앞 계단 · 난간(눈 모자) · 붉은 기둥 4개(네 모서리) · 단청 띠 · 곡선 기와지붕(추녀 들림)+눈 · 용마루 · 범종(BronzeBell.tsx)·당목 · 처마 등 4개 · 계단 앞 석등 2개
// 원점 = 기단 앞 가운데 바닥이 아니라 "건물 중심 바닥". 앞(계단) 쪽이 +z.
// 성능: 반복 부품(기둥·난간 기둥·눈 모자)은 인스턴싱, 진짜 조명 없음(불빛은 Glow 셰이더)
import { useLayoutEffect, useMemo, useRef } from "react";
import { BackSide, Object3D, type InstancedMesh } from "three";
import BronzeBell from "./BronzeBell";
import StoneLantern from "./StoneLantern";
import Glow from "./Glow";
import { makeRoofGeometry, ridgeLength, type RoofShape } from "./roofGeometry";

const C = {
  snow: "#eee9fb",
  stone: "#9a92b9",
  stoneDark: "#756e98",
  roof: "#2c3566",
  roofDark: "#222a52",
  pillar: "#a43a2d",
  dancheong: "#3d7a66",
  dancheongRed: "#b4483a",
  wood: "#7a4a33",
  bell: "#d1a54c",
  lamp: "#ffcf7a",
  lampBody: "#c4543b",
};

const BASE_TOP = 1.9; // 마루 높이
const ROOF_Y = 5.15; // 처마 높이
const ROOF: RoofShape = { width: 9.6, depth: 7, height: 2.1, ridge: 0.42, cornerLift: 0.95, curve: 1.7 };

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
    for (const x of [-2.9, 2.9]) for (const z of [-2.1, 2.1]) out.push([x, BASE_TOP + pillarH / 2, z]);
    return out;
  }, [pillarH]);
  const ref = useInstances(pillars);
  const frameY = ROOF_Y - 0.2;
  return (
    <>
      <instancedMesh ref={ref} args={[undefined, undefined, pillars.length]}>
        <cylinderGeometry args={[0.24, 0.27, pillarH, 10]} />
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
  const tiles = useMemo(() => makeRoofGeometry(ROOF, 14), []);
  // 같은 곡면의 안쪽 82%를 살짝 띄워 눈으로 덮음
  const snow = useMemo(() => makeRoofGeometry(ROOF, 12, 0.82, 0.08), []);
  // 지붕 꼭대기 평평한 구간과 같은 길이 → 양 끝 장식이 지붕 위에 붙음
  const ridgeLen = ridgeLength(ROOF);
  const top = ROOF_Y + ROOF.height;
  return (
    <group>
      {/* 윗면 기와 + 아랫면(처마 밑) 단청 초록 — 같은 곡면을 앞·뒷면 다른 색으로 */}
      <mesh geometry={tiles} position={[0, ROOF_Y, 0]}>
        <meshLambertMaterial color={C.roof} flatShading />
      </mesh>
      <mesh geometry={tiles} position={[0, ROOF_Y - 0.02, 0]}>
        <meshLambertMaterial color={C.dancheong} side={BackSide} />
      </mesh>
      <mesh geometry={snow} position={[0, ROOF_Y, 0]}>
        <meshLambertMaterial color={C.snow} flatShading />
      </mesh>
      {/* 용마루 + 양 끝 장식 + 눈 */}
      <mesh position={[0, top + 0.12, 0]}>
        <boxGeometry args={[ridgeLen, 0.3, 0.36]} />
        <meshLambertMaterial color={C.roofDark} />
      </mesh>
      <mesh position={[0, top + 0.3, 0]}>
        <boxGeometry args={[ridgeLen - 0.2, 0.08, 0.3]} />
        <meshLambertMaterial color={C.snow} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (ridgeLen / 2), top + 0.4, 0]} rotation={[0, 0, s * -0.25]}>
          <boxGeometry args={[0.3, 0.7, 0.32]} />
          <meshLambertMaterial color={C.roofDark} />
        </mesh>
      ))}
    </group>
  );
}

/** 처마 귀퉁이에 매단 등 4개 + 계단 앞 석등 2개 (색만 밝게 + 빛 번짐) */
function Lamps(): React.ReactNode {
  const hanging: [number, number, number][] = [
    [-3.6, ROOF_Y - 0.55, 2.6],
    [3.6, ROOF_Y - 0.55, 2.6],
    [-3.6, ROOF_Y - 0.55, -2.6],
    [3.6, ROOF_Y - 0.55, -2.6],
  ];
  const stone: [number, number, number][] = [
    [-2.4, 0, 6.3],
    [2.4, 0, 6.3],
  ];
  return (
    <>
      {hanging.map(([x, y, z]) => (
        <group key={`h${x}${z}`} position={[x, y, z]}>
          <mesh>
            <cylinderGeometry args={[0.2, 0.2, 0.42, 8]} />
            <meshBasicMaterial color={C.lamp} />
          </mesh>
          <mesh position={[0, 0.24, 0]}>
            <cylinderGeometry args={[0.12, 0.22, 0.08, 8]} />
            <meshLambertMaterial color={C.lampBody} />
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
