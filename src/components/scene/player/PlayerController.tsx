"use client";

// 내 캐릭터 + 3인칭 카메라 — 마을 장면(Canvas) 안.
// 이동: PC WASD·방향키 / 폰 조이스틱(joystickInput). 카메라가 보는 쪽이 앞. 걸을 수 있는 곳 계산(walkable)으로 높이·막힘·미끄러짐.
// 시점: 화면을 끌면 캐릭터 둘레로 돌고(좌우), 위아래로 끌면 하늘도 올려다봄. 짧게 누르기는 등불 고르기(등불 코드가 처리).
// 확대·축소: 마우스 휠 / 두 손가락 벌리기·모으기 (2.5 ~ 12m).
// 매 프레임 바뀌는 값(위치·각도·빠르기)은 ref 로만 — 다시 그리기 없음.
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { Vector3, type Group, type Mesh } from "three";
import { selfEmote } from "@/lib/emotes/emoteState";
import { onCookingEat, type EatFoodId } from "@/lib/cooking/cookingEvents";
import { joystickInput } from "@/lib/player/joystickInput";
import { playerState } from "@/lib/player/playerState";
import { emitZone, zoneAt, type ZoneId } from "@/lib/player/zones";
import Character from "../character/Character";
import { hanbokColorById } from "../character/characterLook";
import { useProfile } from "@/lib/player/profile";
import { cameraFovFor } from "../village/camera";
import { moveCharacter, spawnPosition, type WalkPosition } from "../village/walkable";
import { NO_OCCLUDE, collectOccluders, visibleDistance } from "./cameraOcclusion";
import {
  FOLLOW,
  TURN_SPEED,
  WALK_SPEED,
  clampPitch,
  easeDistance,
  keyboardVector,
  moveVector,
  orbitPosition,
  turnToward,
  zoomByPinch,
  zoomByTouchpad,
  zoomByWheel,
} from "./followCamera";

/** [먹기] 뒤 먹는 동작을 보여 주는 시간(ms) */
const EAT_MS = 4000;
/** 가림 확인 간격(프레임) — 매 프레임 하지 않아도 충분 */
const OCCLUSION_EVERY = 4;
/** 가릴 수 있는 물체 목록을 새로 모으는 간격(프레임) */
const OCCLUDERS_REFRESH = 120;

/** 캐릭터 크기 배율 */
export const PLAYER_SCALE = 1.35;

/** 글 쓰는 칸에 입력 중이면 WASD 가 캐릭터를 움직이지 않게 */
function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
}

export default function PlayerController(): React.ReactNode {
  const gl = useThree((s) => s.gl);
  const { profile } = useProfile();
  const body = useRef<Group>(null);
  const pos = useRef<WalkPosition>(spawnPosition());
  const facing = useRef<number>(Math.PI); // 처음엔 북쪽(보신각)을 봄
  const yaw = useRef<number>(FOLLOW.startYaw);
  const pitch = useRef<number>(FOLLOW.startPitch);
  /** 캐릭터에서 카메라까지 거리 — 휠·두 손가락으로 바뀜 */
  const distance = useRef<number>(FOLLOW.distance);
  const speed = useRef<number>(0);
  // 가림 — 지붕·들보·종에 캐릭터가 가려지면 카메라를 그 앞으로 당김
  const occluders = useRef<Mesh[]>([]);
  const allowed = useRef<number>(FOLLOW.maxDistance);
  const shownDistance = useRef<number>(FOLLOW.distance);
  const frame = useRef<number>(0);
  const keys = useRef<Set<string>>(new Set());
  const look = useRef<Vector3>(new Vector3());
  const placed = useRef<boolean>(false);
  /** 지금 들어와 있는 근접 자리 — 바뀔 때만 화면 버튼에 알림 */
  const zone = useRef<ZoneId | null>(null);
  /** 화면에 보이는 발 높이 — 계단 한 칸(0.3m)씩 툭툭 튀지 않게 실제 높이를 부드럽게 따라감 */
  const shownY = useRef<number>(spawnPosition().y);

  // 먹는 중 — [먹기] 이벤트가 오면 EAT_MS 동안
  const [eating, setEating] = useState<boolean>(false);
  const [food, setFood] = useState<EatFoodId>("mandu");
  const eatingRef = useRef<boolean>(false);
  useEffect((): void => {
    eatingRef.current = eating;
  }, [eating]);
  useEffect((): (() => void) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const off = onCookingEat((kind: EatFoodId): void => {
      setFood(kind);
      setEating(true);
      clearTimeout(timer);
      timer = setTimeout((): void => setEating(false), EAT_MS);
    });
    return (): void => {
      off();
      clearTimeout(timer);
    };
  }, []);

  // 키보드
  useEffect((): (() => void) => {
    const down = (e: KeyboardEvent): void => {
      if (isTyping(e.target)) return;
      keys.current.add(e.code);
    };
    const up = (e: KeyboardEvent): void => {
      keys.current.delete(e.code);
    };
    const clear = (): void => keys.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return (): void => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, []);

  // 화면 끌어서 시점 돌리기 (한 손가락·마우스) · 두 손가락 벌리기/모으기와 마우스 휠로 확대·축소
  // 두 손가락을 쓰는 동안엔 회전하지 않음 (화면이 같이 돌지 않게)
  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchGap = useRef<number>(0);
  useEffect((): (() => void) => {
    const el = gl.domElement;
    const gapNow = (): number => {
      const [a, b] = [...pointers.current.values()];
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };
    const onDown = (e: PointerEvent): void => {
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.current.size === 2) pinchGap.current = gapNow();
    };
    const onMove = (e: PointerEvent): void => {
      const last = pointers.current.get(e.pointerId);
      if (!last) return;
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.current.size >= 2) {
        const gap = gapNow();
        distance.current = zoomByPinch(distance.current, pinchGap.current, gap);
        pinchGap.current = gap;
        return;
      }
      yaw.current -= (e.clientX - last.x) * FOLLOW.yawPerPx;
      pitch.current = clampPitch(pitch.current + (e.clientY - last.y) * FOLLOW.pitchPerPx);
    };
    const onUp = (e: PointerEvent): void => {
      pointers.current.delete(e.pointerId);
      if (pointers.current.size < 2) pinchGap.current = 0;
    };
    const onWheel = (e: WheelEvent): void => {
      e.preventDefault(); // 페이지가 같이 스크롤·확대되지 않게
      // 줄 단위로 오는 휠(deltaMode 1)은 픽셀로 바꿈. 터치패드 핀치는 Ctrl+휠로 오고 값이 작아 따로
      const deltaY = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      distance.current = e.ctrlKey ? zoomByTouchpad(distance.current, deltaY) : zoomByWheel(distance.current, deltaY);
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return (): void => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [gl]);

  useFrame(({ camera, size, scene }, rawDelta): void => {
    const dt = Math.min(0.05, rawDelta); // 탭을 오래 비웠다 돌아와도 한 번에 멀리 가지 않게
    // 화각은 화면 비율에 맞춤 (세로 폰에서도 옆이 잘리지 않게)
    if ("fov" in camera) {
      const fov = cameraFovFor(size.width / Math.max(1, size.height));
      if (Math.abs(camera.fov - fov) > 0.01) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }

    const kb = keyboardVector(keys.current);
    const input = Math.hypot(kb.x, kb.y) > 0 ? kb : joystickInput;
    const mv = moveVector(input.x, input.y, yaw.current);
    const before = pos.current;
    if (mv.amount > 0) {
      const step = WALK_SPEED * mv.amount * dt;
      pos.current = moveCharacter(before, mv.dx * step, mv.dz * step);
      facing.current = turnToward(facing.current, Math.atan2(mv.dx, mv.dz), TURN_SPEED * dt);
      if (eatingRef.current) {
        eatingRef.current = false; // 움직이면 먹기 끝
        setEating(false);
      }
    } else if (eatingRef.current) {
      // 먹는 동안은 카메라 쪽(가게를 등진 쪽)을 봐서 먹는 모습이 잘 보이게
      const toCam = Math.atan2(camera.position.x - before.x, camera.position.z - before.z);
      facing.current = turnToward(facing.current, toCam, TURN_SPEED * dt);
    }
    const moved = Math.hypot(pos.current.x - before.x, pos.current.z - before.z) / Math.max(1e-4, WALK_SPEED * dt);
    speed.current += (Math.min(1, moved) - speed.current) * Math.min(1, dt * 12);

    const p = pos.current;
    // 미니맵이 읽는 내 위치·방향
    playerState.x = p.x;
    playerState.z = p.z;
    playerState.facing = facing.current;
    const nextZone = zoneAt(p.x, p.z);
    if (nextZone !== zone.current) {
      zone.current = nextZone;
      emitZone(nextZone);
    }
    shownY.current += (p.y - shownY.current) * Math.min(1, dt * 14);
    if (body.current) {
      body.current.position.set(p.x, shownY.current, p.z);
      body.current.rotation.y = facing.current;
    }

    // 카메라: 캐릭터 둘레 궤도 위치로 부드럽게 따라감
    const target: [number, number, number] = [p.x, shownY.current + FOLLOW.lookHeight, p.z];
    if (frame.current % OCCLUDERS_REFRESH === 0) occluders.current = collectOccluders(scene);
    if (frame.current % OCCLUSION_EVERY === 0) {
      allowed.current = visibleDistance(occluders.current, target, yaw.current, pitch.current, distance.current, shownY.current);
    }
    frame.current += 1;
    shownDistance.current = easeDistance(shownDistance.current, Math.min(distance.current, allowed.current), dt);
    const [cx, cy, cz] = orbitPosition(target, yaw.current, pitch.current, shownDistance.current, shownY.current);
    if (!placed.current) {
      camera.position.set(cx, cy, cz);
      placed.current = true;
    } else {
      const k = 1 - Math.exp(-10 * dt);
      camera.position.set(
        camera.position.x + (cx - camera.position.x) * k,
        camera.position.y + (cy - camera.position.y) * k,
        camera.position.z + (cz - camera.position.z) * k,
      );
    }
    look.current.set(target[0], target[1], target[2]);
    camera.lookAt(look.current);
  });

  return (
    <group ref={body} userData={NO_OCCLUDE}>
      {/* 마을(보신각·석등)에 비해 작아 보여서 1.35배 (키 약 1.55m) */}
      <group scale={PLAYER_SCALE}>
        {/* 온보딩에서 고른 성별 · 처음 랜덤으로 정해진 한복 색 (정하기 전엔 남자·첫 색) */}
        <Character eating={eating} food={food} emoteRef={selfEmote} gender={profile?.gender ?? "male"} color={hanbokColorById(profile?.colorId ?? "")} speedRef={speed} />
      </group>
    </group>
  );
}
