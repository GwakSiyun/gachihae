"use client";

// 보신각 자리 묶음 — 보신각 모델 + 계단 앞 "보신각 종 · 곧 열려요" 팻말 (미리보기에서 맞춘 위치 그대로)
// 메인 마을과 /preview/bell 이 같은 묶음을 써서 두 곳 모습이 늘 같다
import BellPavilion from "./BellPavilion";
import { BELL_PLACE } from "./places";
import Signpost from "./Signpost";

interface BosingakPlaceProps {
  /** 바닥 기준 위치 (x, z). 미리보기는 원점, 마을은 BELL_PLACE.center */
  center?: readonly [number, number];
  /** 팻말이 카메라 쪽을 보게 돌리는 각도 */
  signRotationY?: number;
  /** 바닥에서 올린 높이 (마을에선 돌 축대 위) */
  elevation?: number;
}

export default function BosingakPlace({ center = [0, 0], signRotationY = 0.3, elevation = 0 }: BosingakPlaceProps): React.ReactNode {
  return (
    <group position={[center[0], elevation, center[1]]}>
      <BellPavilion />
      {/* 계단 앞 왼쪽 석등(x -2.4) 바로 옆 — 판 끝이 석등과 약 0.4m 떨어져 가리지 않음.
          아직 열리지 않은 곳이라 "곧 열려요" (없는 기능을 있는 척하지 않음) */}
      <Signpost title="보신각 종" sub="곧 열려요" position={[-3.7, 0, BELL_PLACE.frontRow]} rotationY={signRotationY} />
    </group>
  );
}
