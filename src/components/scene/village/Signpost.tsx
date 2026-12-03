'use client';

// 장소 팻말 — 땅에 박힌 기둥 하나(판 가운데) + 옆으로 넓은 나무판 + 판 위 눈. 글자는 나무판 그림에 직접 그려서 3D로 같이 돈다.
// 글자 그림은 512×256 캔버스 한 장 (이미지 파일·폰트 파일 없음, 기기 한글 글꼴 사용)
// 글자 면은 조명 영향 없이(MeshBasic) 그려 어두운 새벽에도 읽히게, 나머지 나무는 조명 받음
import { useEffect, useMemo } from 'react';
import { CanvasTexture } from 'three';
import { PALETTE } from './palette';

const WOOD = '#7a4a2e';
const WOOD_DARK = '#4f2f1e';
const POST = '#3d2618';
const SNOW = PALETTE.snow;
const FONT =
  '"Apple SD Gothic Neo", "Pretendard", "Noto Sans KR", "Malgun Gothic", sans-serif';

// 사람 키(약 1.7m) 기준 작은 팻말 — 판 1.75×0.8m, 기둥 1.7m (예전 2.4×1.1m·2.3m 는 너무 컸음)
const BOARD_W = 1.75;
const BOARD_H = 0.8;
const BOARD_D = 0.1;
const POST_H = 1.7;

/** 나무판 앞면 그림: 테두리 + 나뭇결 몇 줄 + 제목(굵게) + 둘째 줄 */
function drawBoard(title: string, sub: string): CanvasTexture {
  const w = 1024;
  const h = Math.round((w * BOARD_H) / BOARD_W);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = WOOD;
    ctx.fillRect(0, 0, w, h);
    // 나뭇결
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
    ctx.lineWidth = 2;
    for (const y of [0.3, 0.52, 0.74]) {
      ctx.beginPath();
      ctx.moveTo(18, h * y);
      ctx.bezierCurveTo(
        w * 0.35,
        h * y - 6,
        w * 0.65,
        h * y + 6,
        w - 18,
        h * y,
      );
      ctx.stroke();
    }
    // 테두리 (진한 바깥 + 밝은 안쪽 선)
    ctx.strokeStyle = WOOD_DARK;
    ctx.lineWidth = 16;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.strokeStyle = 'rgba(255, 225, 180, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 22, w - 44, h - 44);
    // 글자
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff1d6';
    ctx.font = `800 128px ${FONT}`;
    ctx.fillText(title, w / 2, h * 0.42, w - 140);
    ctx.fillStyle = '#f3d9ae';
    ctx.font = `600 68px ${FONT}`;
    ctx.fillText(sub, w / 2, h * 0.72, w - 100);
  }
  const texture = new CanvasTexture(canvas);
  texture.anisotropy = 16;
  return texture;
}

interface SignpostProps {
  title: string;
  sub: string;
  position: readonly [number, number, number];
  /** 세로축 회전 (라디안) — 0 이면 판 앞면이 +z 를 봄 */
  rotationY?: number;
  /** 기둥 기준 나무판 가로 위치 (+ 오른쪽). 기본 0 = 기둥이 판 가운데 */
  boardOffset?: number;
}

export default function Signpost({
  title,
  sub,
  position,
  rotationY = 0,
  boardOffset = 0,
}: SignpostProps): React.ReactNode {
  const texture = useMemo(() => drawBoard(title, sub), [title, sub]);
  useEffect((): (() => void) => () => texture.dispose(), [texture]);

  const boardY = POST_H - BOARD_H / 2 - 0.08;
  return (
    <group
      position={[position[0], position[1], position[2]]}
      rotation={[0, rotationY, 0]}
    >
      {/* 기둥 + 꼭대기 눈 */}
      <mesh position={[0, POST_H / 2, 0]}>
        <cylinderGeometry args={[0.055, 0.065, POST_H, 8]} />
        <meshLambertMaterial color={POST} />
      </mesh>
      <mesh position={[0, POST_H + 0.03, 0]}>
        <cylinderGeometry args={[0.07, 0.065, 0.05, 8]} />
        <meshLambertMaterial color={SNOW} />
      </mesh>
      <group position={[boardOffset, boardY, BOARD_D / 2 + 0.065]}>
        {/* 나무판 몸통 (옆·뒤) */}
        <mesh>
          <boxGeometry args={[BOARD_W, BOARD_H, BOARD_D]} />
          <meshLambertMaterial color={WOOD_DARK} />
        </mesh>
        {/* 앞면 글자 그림 — 조명 영향 없이 */}
        <mesh position={[0, 0, BOARD_D / 2 + 0.002]}>
          <planeGeometry args={[BOARD_W, BOARD_H]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
        {/* 판 위 눈 */}
        <mesh position={[0, BOARD_H / 2 + 0.03, 0]}>
          <boxGeometry args={[BOARD_W + 0.05, 0.06, BOARD_D + 0.05]} />
          <meshLambertMaterial color={SNOW} />
        </mesh>
      </group>
    </group>
  );
}
