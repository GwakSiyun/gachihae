"use client";

// 범종 — 실제 보신각종 사진(사용자 참고)의 생김새를 기본 도형으로 (외부 3D 파일 없음)
// - 몸통: 평평한 정수리 + 둥근 어깨, 옆면은 바깥으로 볼록하게 휘며 아래로 넓어지는 둥근 사다리꼴, 입은 살짝 오므림 (bellProfile.ts)
// - 띠: 어깨 아래 상대 · 허리 아래 가는 줄 3개 · 맨 아래 두꺼운 하대
// - 유곽: 위쪽 네 군데 네모 칸(돌기 9개씩) / 당좌: 치는 자리 둥근 판(좌우)
// - 용뉴(고리)·음통(소리 대롱) / 당목: 옆에 줄로 매단 통나무 (종 치는 나무)
// 바닥 가까이 낮게 걸린 모습. 반복 부품(돌기 36개)은 인스턴싱
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { DoubleSide, LatheGeometry, Object3D, Vector2, type Group, type InstancedMesh } from "three";
import { onBellStrike, strikePose } from "@/lib/bell/bellStrike";
import { BELL_SHAPE, bellProfile } from "./bellProfile";

const GOLD = "#d1a54c";
const GOLD_DARK = "#a9802f";
const GOLD_LIGHT = "#e4c071";
const LOG = "#8a5a3a";
const ROPE = "#d8c7a0";

const BODY_HEIGHT = BELL_SHAPE.height;
/** 몸통 옆모습 (반지름, 높이) — 위 꼭대기에서 아래 입까지 (bellProfile.ts) */
const PROFILE: readonly (readonly [number, number])[] = bellProfile();
/** 고리 끝까지 전체 높이 */
export const BELL_TOTAL_HEIGHT = BODY_HEIGHT + 0.45;

/** 높이 y 에서 몸통 반지름 (띠·부품을 표면에 붙이는 용도) */
function radiusAt(y: number): number {
  for (let i = 0; i < PROFILE.length - 1; i++) {
    const a = PROFILE[i];
    const b = PROFILE[i + 1];
    if (!a || !b) continue;
    const [ra, ya] = a;
    const [rb, yb] = b;
    if (y <= ya && y >= yb) {
      const t = ya === yb ? 0 : (ya - y) / (ya - yb);
      return ra + (rb - ra) * t;
    }
  }
  return 0.8;
}

const PANEL_Y = 1.6;

/** 유곽 4칸 × 돌기 9개 위치 */
function knobSpots(): [number, number, number][] {
  const spots: [number, number, number][] = [];
  for (let k = 0; k < 4; k++) {
    const angle = Math.PI / 4 + (k * Math.PI) / 2;
    for (let row = -1; row <= 1; row++) {
      for (let col = -1; col <= 1; col++) {
        const y = PANEL_Y + row * 0.11;
        const r = radiusAt(y) + 0.045;
        const side = col * 0.11;
        spots.push([Math.sin(angle) * r + Math.cos(angle) * side, y, Math.cos(angle) * r - Math.sin(angle) * side]);
      }
    }
  }
  return spots;
}

/** 몸통에 두른 띠 하나 (표면보다 살짝 두껍게) */
function Band({ y, height, extra, color }: { y: number; height: number; extra: number; color: string }): React.ReactNode {
  const top = radiusAt(Math.min(BODY_HEIGHT, y + height / 2)) + extra;
  const bottom = radiusAt(Math.max(0, y - height / 2)) + extra;
  return (
    <mesh position={[0, y, 0]}>
      <cylinderGeometry args={[top, bottom, height, 28]} />
      <meshLambertMaterial color={color} />
    </mesh>
  );
}

export default function BronzeBell({ top }: { top: number }): React.ReactNode {
  const body = useMemo(() => new LatheGeometry(PROFILE.map(([r, y]) => new Vector2(r, y)), 32), []);
  const knobs = useMemo(() => knobSpots(), []);
  const knobRef = useRef<InstancedMesh>(null);

  useLayoutEffect((): void => {
    const mesh = knobRef.current;
    if (!mesh) return;
    const o = new Object3D();
    knobs.forEach(([x, y, z], i) => {
      o.position.set(x, y, z);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [knobs]);

  const panelR = radiusAt(PANEL_Y) + 0.012;
  const strikeY = 0.62;
  const strikeR = radiusAt(strikeY) + 0.014;
  const hangHeight = BELL_TOTAL_HEIGHT + 0.15; // 종 바닥 기준 들보 높이 (대략)
  const logCenterX = -(strikeR + 0.12 + 0.85);

  // 종 치기 — 버튼을 누르면 당목이 종을 치고(줄 매단 곳 축) 종도 살짝 흔들림 (bellStrike). 매 프레임 ref 로만
  const getState = useThree((st) => st.get);
  const struckAt = useRef<number | null>(null);
  const bellSwing = useRef<Group>(null);
  const logSwing = useRef<Group>(null);
  useEffect((): (() => void) => onBellStrike((): void => {
    struckAt.current = getState().clock.elapsedTime;
  }), [getState]);
  useFrame(({ clock }): void => {
    const start = struckAt.current;
    const pose = strikePose(start === null ? -1 : clock.elapsedTime - start);
    if (bellSwing.current) bellSwing.current.rotation.z = pose.bell;
    if (logSwing.current) logSwing.current.rotation.z = pose.log;
  });

  return (
    <group position={[0, top - BELL_TOTAL_HEIGHT, 0]}>
      {/* 종 — 거는 쇠(위)를 축으로 흔들림 */}
      <group ref={bellSwing} position={[0, hangHeight, 0]}>
      <group position={[0, -hangHeight, 0]}>
      {/* 몸통 — 입 안쪽도 보이게 양면 */}
      <mesh geometry={body}>
        <meshLambertMaterial color={GOLD} side={DoubleSide} />
      </mesh>
      {/* 띠: 상대 · 허리 아래 가는 줄 3개 · 하대 */}
      <Band y={1.92} height={0.12} extra={0.02} color={GOLD_DARK} />
      <Band y={2.04} height={0.04} extra={0.015} color={GOLD_DARK} />
      {[0.86, 0.96, 1.06].map((y) => (
        <Band key={y} y={y} height={0.035} extra={0.015} color={GOLD_DARK} />
      ))}
      <Band y={0.17} height={0.3} extra={0.025} color={GOLD_DARK} />
      <Band y={0.33} height={0.03} extra={0.035} color={GOLD_LIGHT} />
      {/* 유곽 네 칸 (돌기 판) */}
      {[0, 1, 2, 3].map((k) => {
        const a = Math.PI / 4 + (k * Math.PI) / 2;
        return (
          <mesh key={k} position={[Math.sin(a) * panelR, PANEL_Y, Math.cos(a) * panelR]} rotation={[0, a, 0]}>
            <boxGeometry args={[0.4, 0.38, 0.02]} />
            <meshLambertMaterial color={GOLD_DARK} />
          </mesh>
        );
      })}
      <instancedMesh ref={knobRef} args={[undefined, undefined, knobs.length]}>
        <icosahedronGeometry args={[0.036, 0]} />
        <meshLambertMaterial color={GOLD_LIGHT} />
      </instancedMesh>
      {/* 당좌 — 종을 치는 자리, 좌우 둥근 판 (테두리 + 가운데) */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * strikeR, strikeY, 0]} rotation={[0, 0, Math.PI / 2]}>
          <mesh>
            <cylinderGeometry args={[0.24, 0.24, 0.03, 18]} />
            <meshLambertMaterial color={GOLD_DARK} />
          </mesh>
          <mesh position={[0, s * 0.02, 0]}>
            <cylinderGeometry args={[0.12, 0.12, 0.03, 12]} />
            <meshLambertMaterial color={GOLD_LIGHT} />
          </mesh>
        </group>
      ))}
      {/* 용뉴(고리) + 음통 + 거는 쇠 */}
      <mesh position={[0, BODY_HEIGHT - 0.02, 0]}>
        <torusGeometry args={[0.24, 0.085, 8, 14, Math.PI]} />
        <meshLambertMaterial color={GOLD_DARK} />
      </mesh>
      <mesh position={[0.34, BODY_HEIGHT + 0.16, 0]}>
        <cylinderGeometry args={[0.07, 0.085, 0.32, 10]} />
        <meshLambertMaterial color={GOLD_DARK} />
      </mesh>
      <mesh position={[0, BODY_HEIGHT + 0.36, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.2, 6]} />
        <meshLambertMaterial color="#3a3550" />
      </mesh>
      </group>
      </group>
      {/* 당목 — 왼쪽 당좌를 겨눈 통나무를 줄 두 개로 매달기. 줄 매단 높이를 축으로 흔들림 (+ 가 종 쪽) */}
      <group ref={logSwing} position={[logCenterX, hangHeight, 0]}>
        <mesh position={[0, strikeY - hangHeight, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.14, 0.14, 1.7, 10]} />
          <meshLambertMaterial color={LOG} />
        </mesh>
        {[0.6, -0.6].map((dx) => (
          <mesh key={dx} position={[dx, (strikeY - hangHeight) / 2, 0]}>
            <cylinderGeometry args={[0.02, 0.02, hangHeight - strikeY, 4]} />
            <meshLambertMaterial color={ROPE} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
