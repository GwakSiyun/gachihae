"use client";

// 한복 입은 캐릭터 (남/여) — 직접 만든 도형만 (외부 에셋 없음). 발바닥이 y=0, 앞이 +z.
// 2등신: 머리가 키의 절반쯤(살짝 옆으로 넓게), 목 없이 몸에 바로 얹힘. 몸·팔다리는 짧고 날씬하게(빵빵하지 않게).
// 어깨·치마·소매는 곡선(회전체·캡슐)으로.
// 색은 살짝 스스로 빛나게(emissive) 해서 아래쪽 그림자가 검게 죽지 않고 포근하게 보이게 한다.
// 걷기: speed 0(서 있음)~1. 먹기: eating 이면 양손으로 만두(또는 떡국 그릇)를 입 앞에 들고 입을 오물오물.
// 움직임은 useFrame 에서 ref 로만 바꾼다 (다시 그리기 없음).
import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Path,
  Quaternion,
  Shape,
  Vector2,
  Vector3,
  type ExtrudeGeometryOptions,
  type Group,
  type Mesh,
} from "three";
import { emotePose, emoteSeconds, type EmoteId, type EmoteSignal } from "@/lib/emotes/emotes";
import EmoteHearts from "./EmoteHearts";
import EatFood, { type FoodKind } from "./EatFood";
import { type Gender, type HanbokColor, mouthOpen, walkPose } from "./characterLook";
import { COLLAR_BAND, COLLAR_V, FEMALE_TOP as FEMALE_PROFILE, MALE_TOP as MALE_PROFILE, surfaceBand, type ProfilePoint } from "./jeogoriLayout";

const SKIN = "#f9dccb";
const HAIR = "#3a2c33";
const EYE = "#2b2233";
const BLUSH = "#f4a3ad"; // 반투명으로 피부에 스미게 (쨍하지 않게)
const COLLAR = "#fbfaf6"; // 동정 (흰 깃)
const SHOE_MALE = "#3b3340"; // 검은 신 — 흰 눈 위에서 발이 묻히지 않게
const MOUTH_INSIDE = "#a8434f";
/** 입 다물었을 때 세로 크기 (가는 선) */
const MOUTH_CLOSED = 0.28;

/** 색 칠하기 — 그림자 쪽도 너무 어둡지 않게 자기 색으로 살짝 밝힘 */
function Soft({ color, glow = 0.3 }: { color: string; glow?: number }): React.ReactNode {
  return <meshLambertMaterial color={color} emissive={color} emissiveIntensity={glow} />;
}

const v = (r: number, y: number): Vector2 => new Vector2(r, y);

// 저고리 회전체 옆모습 — 깃(동정) 띠 계산과 같은 값을 쓰려고 jeogoriLayout 에 둠
const toLathe = (profile: readonly ProfilePoint[]): Vector2[] => profile.map(([r, y]) => v(r, y));
const MALE_TOP = toLathe(MALE_PROFILE);
const FEMALE_TOP = toLathe(FEMALE_PROFILE);


// 치마: 가슴에서 묶어 아래로 볼록하게 퍼지고 밑단은 둥글게
const SKIRT_HEIGHT = 0.48;
const SKIRT = [v(0, 0), v(0.3, 0), v(0.328, 0.03), v(0.322, 0.1), v(0.275, 0.24), v(0.21, 0.37), v(0.165, 0.45), v(0.152, 0.48), v(0, 0.48)];

const HEAD_R = 0.3;
/** 눈 높이 (머리 중심 기준) — 앞머리와 너무 붙지 않게 조금 아래 */
const EYE_Y = -0.015;
/** 머리를 옆으로 살짝 넓게 (동글넓적한 얼굴) */
const HEAD_WIDE = 1.07;
/** 먹는 자세: 팔을 앞으로 드는 각도(라디안, 아래로 늘어진 팔 기준) · 안쪽으로 모으는 각도 */
const EAT_ARM_X = -1.75;
const EAT_ARM_IN = 0.5;
/** 무릎 꿇을 때 몸이 내려앉는 정도(엉덩이 높이 비율) · 다리가 뒤로 접히는 각도 */
const KNEEL_DROP = 0.85;
const KNEEL_LEG_ANGLE = 1.5;
const MALE = { hipY: 0.28, torsoY: 0.24, torsoTop: 0.61 };
const FEMALE = { hipY: 0.2, torsoY: 0.44, torsoTop: 0.62, skirtY: 0.02 };

/** V자 깃 띠 하나 — 몸통 곡면을 따라 휘는 납작한 띠 */
function collarGeometry(
  profile: readonly ProfilePoint[],
  from: readonly [number, number],
  to: readonly [number, number],
  width: number,
  lift: number,
): BufferGeometry {
  const band = surfaceBand(profile, from, to, width, lift, 12);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(band.positions, 3));
  geometry.setIndex(band.indices);
  geometry.computeVertexNormals();
  return geometry;
}

interface CollarPiece {
  geometry: BufferGeometry;
  /** gi = 색 깃(치마·바지 색), dongjeong = 흰 동정 */
  kind: "gi" | "dongjeong";
}

/**
 * 아래 띠 → 위 띠 순서, 각각 색 깃 위에 흰 동정. 겹치는 순서대로 2.5mm 씩 더 띄움 —
 * 깊이가 거의 같으면 픽셀마다 앞뒤가 바뀌어 띠가 지글지글 깨져 보임(z-fighting).
 * "앞에 그리기"(polygonOffset)는 쓰지 않음 — 턱에 가려야 할 부분까지 턱을 뚫고 보여 들쭉날쭉해짐
 */
function collarPieces(profile: readonly ProfilePoint[], v: (typeof COLLAR_V)["male" | "female"]): CollarPiece[] {
  const { giWidth, dongjeongWidth, lift } = COLLAR_BAND;
  return [
    { geometry: collarGeometry(profile, v.under.from, v.under.to, giWidth, lift), kind: "gi" },
    { geometry: collarGeometry(profile, v.under.from, v.under.to, dongjeongWidth, lift + 0.0025), kind: "dongjeong" },
    { geometry: collarGeometry(profile, v.over.from, v.over.to, giWidth, lift + 0.005), kind: "gi" },
    { geometry: collarGeometry(profile, v.over.from, v.over.to, dongjeongWidth, lift + 0.0075), kind: "dongjeong" },
  ];
}

/** 머리를 몸에 묻는 깊이 — 머리 중심 = 저고리 위끝 + 반지름 - 이 값 */
const HEAD_SINK = 0.08;


const COLLAR_PIECES = {
  male: collarPieces(MALE_PROFILE, COLLAR_V.male),
  female: collarPieces(FEMALE_PROFILE, COLLAR_V.female),
} as const;

interface CharacterProps {
  gender: Gender;
  color: HanbokColor;
  /** 0 서 있음 ~ 1 걷기 */
  speed?: number;
  /** 매 프레임 바뀌는 걷기 빠르기 (내 캐릭터 — 다시 그리지 않고 ref 로) — 있으면 speed 대신 씀 */
  speedRef?: RefObject<number>;
  position?: readonly [number, number, number];
  rotationY?: number;
  /** 여러 캐릭터가 같은 박자로 걷지 않게 */
  timeOffset?: number;
  /** 떡국·만두 먹는 중 — 입을 오물오물 */
  eating?: boolean;
  /** 먹는 음식 — 만두(기본) · 떡국 */
  food?: FoodKind;
  /** 인사·하트·절 신호 — 매 프레임 읽음(다시 그리지 않음). key 가 바뀌면 처음부터. 걷기 시작하면 멈춤 */
  emoteRef?: RefObject<EmoteSignal | null>;
}

/** 머리카락 — 이마 위로 덮는 반구 + 남자 귀밑머리 / 여자 옆머리·쪽머리·긴 비녀(양끝 구슬) */
function Hair({ gender, accent }: { gender: Gender; accent: string }): React.ReactNode {
  return (
    <>
      <mesh rotation={[-0.38, 0, 0]}>
        <sphereGeometry args={[HEAD_R + 0.016, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
        <Soft color={HAIR} glow={0.15} />
      </mesh>
      {gender === "male" ? (
        [-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.273, -0.027, -0.041]} scale={[0.5, 1, 0.8]}>
            <sphereGeometry args={[0.082, 10, 8]} />
            <Soft color={HAIR} glow={0.15} />
          </mesh>
        ))
      ) : (
        <>
          {/* 얼굴 양옆으로 내려오는 옆머리 — 정면에서도 머리 모양이 보이게 */}
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * 0.252, -0.068, -0.027]} scale={[0.45, 1, 0.75]}>
              <sphereGeometry args={[0.177, 12, 10]} />
              <Soft color={HAIR} glow={0.15} />
            </mesh>
          ))}
          {/* 쪽머리 + 긴 비녀 — 비녀 양끝이 머리 밖으로 나와 정면에서도 보임 */}
          <group position={[0, -0.082, -0.307]}>
            <mesh>
              <sphereGeometry args={[0.15, 14, 10]} />
              <Soft color={HAIR} glow={0.15} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.02, 0.02, 0.74, 8]} />
              <Soft color={accent} />
            </mesh>
            {[-1, 1].map((side) => (
              <mesh key={side} position={[side * 0.37, 0, 0]}>
                <sphereGeometry args={[0.035, 10, 8]} />
                <Soft color={accent} />
              </mesh>
            ))}
          </group>
        </>
      )}
    </>
  );
}

/**
 * 얼굴 스티커 — 머리 곡면 위 (x, y) 지점에 표면 방향으로 붙인 납작한 점.
 * 공을 머리 밖에 붙이면 옆에서 볼 때 눈이 툭 튀어나와 무서워 보여서, 곡면에 눌러 붙인다.
 */
function FaceDot({
  x,
  y,
  radius,
  color,
  lift = 0.002,
  scale = [1, 1],
  opacity = 1,
  dotRef,
}: {
  x: number;
  y: number;
  radius: number;
  color: string;
  lift?: number;
  scale?: readonly [number, number];
  opacity?: number;
  dotRef?: RefObject<Mesh | null>;
}): React.ReactNode {
  const z = Math.sqrt(Math.max(0, HEAD_R * HEAD_R - x * x - y * y));
  const normal = new Vector3(x, y, z).normalize();
  const quaternion = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal);
  const p = normal.clone().multiplyScalar(HEAD_R + lift);
  return (
    <mesh ref={dotRef} position={[p.x, p.y, p.z]} quaternion={quaternion} scale={[scale[0], scale[1], 0.18]}>
      <sphereGeometry args={[radius, 16, 12]} />
      <meshBasicMaterial color={color} transparent={opacity < 1} opacity={opacity} />
    </mesh>
  );
}

function Head({
  y,
  gender,
  accent,
  mouthRef,
}: {
  y: number;
  gender: Gender;
  accent: string;
  mouthRef: RefObject<Mesh | null>;
}): React.ReactNode {
  return (
    <group position={[0, y, 0]} scale={[HEAD_WIDE, 1, 1]}>
      {/* 면을 촘촘히 — 턱이 깃 띠를 가리는 경계가 들쭉날쭉하지 않게 */}
      <mesh>
        <sphereGeometry args={[HEAD_R, 48, 36]} />
        <Soft color={SKIN} glow={0.35} />
      </mesh>
      <Hair gender={gender} accent={accent} />
      {/* 눈(하이라이트 점) · 볼 — 전부 얼굴 곡면에 납작하게 */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <FaceDot x={side * 0.1} y={EYE_Y} radius={0.034} color={EYE} />
          <FaceDot x={side * 0.1 + 0.012} y={EYE_Y + 0.013} radius={0.0105} color="#ffffff" lift={0.006} />
          <FaceDot x={side * 0.172} y={EYE_Y - 0.072} radius={0.044} color={BLUSH} scale={[1, 0.62]} opacity={0.55} />
        </group>
      ))}
      {/* 입 — 다물면 가는 선, 먹을 땐 세로로 벌어짐 (scale.y 를 useFrame 에서 바꿈) */}
      <FaceDot x={0} y={EYE_Y - 0.12} radius={0.04} color={MOUTH_INSIDE} scale={[1.1, MOUTH_CLOSED]} dotRef={mouthRef} />
    </group>
  );
}

type Vec3 = readonly [number, number, number];

// 고름 — 얇은 천 리본. 평면 도형에 아주 얇은 두께만 주고 모서리를 살짝 둥글게 (공·막대를 붙인 티가 나지 않게)
const RIBBON_EXTRUDE: ExtrudeGeometryOptions = {
  depth: 0.004,
  bevelEnabled: true,
  bevelThickness: 0.002,
  bevelSize: 0.002,
  bevelSegments: 2,
  curveSegments: 16,
};

/** 한쪽으로 나온 고리 — 매듭 쪽은 좁고 끝은 둥근 물방울 모양 천, 가운데 작은 구멍 (매듭 오른쪽, 살짝 위로) */
function ribbonLoopShape(): Shape {
  const shape = new Shape();
  shape.moveTo(0, -0.008);
  shape.bezierCurveTo(0.03, -0.024, 0.078, -0.016, 0.08, 0.006);
  shape.bezierCurveTo(0.082, 0.028, 0.036, 0.032, 0, 0.01);
  shape.closePath();
  const hole = new Path();
  hole.absellipse(0.05, 0.005, 0.018, 0.0075, 0, Math.PI * 2, true, 0.1);
  shape.holes.push(hole);
  return shape;
}

/**
 * 늘어진 가닥 — 매듭 뒤(0,0)에서 좁게(topWidth) 나와 아래로 갈수록 넓어지는 사다리꼴.
 * 천처럼 살짝 휘고(bend), 끝은 사선으로 잘림
 */
function ribbonTailShape(length: number, width: number, bend: number, topWidth: number = 0.012): Shape {
  const shape = new Shape();
  // 위쪽(매듭에 가려지는 길이)까지는 좁게 유지하다가 그 아래에서 넓어짐 — 시작부터 넓어지면 매듭 옆으로 삐져나옴
  const narrow = 0.035;
  shape.moveTo(-topWidth / 2, 0);
  shape.lineTo(topWidth / 2, 0);
  shape.bezierCurveTo(topWidth / 2, -narrow, width / 2 + bend, -length * 0.55, width / 2 + 0.005, -length + 0.012);
  shape.lineTo(-width / 2 - 0.004, -length);
  shape.bezierCurveTo(-width / 2 + bend, -length * 0.55, -topWidth / 2, -narrow, -topWidth / 2, 0);
  return shape;
}

/** 매듭 — 작고 납작한, 모서리가 많이 둥근 사각형 */
function ribbonKnotShape(): Shape {
  const w = 0.034;
  const h = 0.03;
  const r = 0.0135; // 모서리를 크게 둥글려 네모 티가 덜 나게 (최대 h/2)
  const shape = new Shape();
  shape.moveTo(-w / 2 + r, -h / 2);
  shape.lineTo(w / 2 - r, -h / 2);
  shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  shape.lineTo(w / 2, h / 2 - r);
  shape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  shape.lineTo(-w / 2 + r, h / 2);
  shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  shape.lineTo(-w / 2, -h / 2 + r);
  shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return shape;
}

const RIBBON_LOOP = ribbonLoopShape();
const RIBBON_KNOT = ribbonKnotShape();
/** 남(짧게) · 여(치마 위로 길게) 가닥 두 개씩 — 긴 가닥, 짧은 가닥 */
const RIBBON_TAILS = {
  male: [ribbonTailShape(0.15, 0.036, -0.008), ribbonTailShape(0.12, 0.032, 0.008)],
  female: [ribbonTailShape(0.24, 0.04, -0.012), ribbonTailShape(0.19, 0.035, 0.01)],
} as const;
/** 몸통 크기에 맞게 리본 전체 크기 */
const RIBBON_SCALE = 0.75;

/**
 * 고름 — 가슴(보는 쪽 왼편)의 리본 매듭: 매듭 + 오른쪽으로 나온 고리 + 아래로 늘어진 두 가닥.
 * tailTilt: 가닥 아래쪽을 앞으로 내미는 각도(매듭에서 꺾임) — 여자는 퍼지는 치마에 박히지 않게.
 */
function Goreum({ knot, gender, tailTilt, accent }: { knot: Vec3; gender: Gender; tailTilt: number; accent: string }): React.ReactNode {
  const [longTail, shortTail] = RIBBON_TAILS[gender];
  // 몸통 겉면 방향으로 돌려 붙임 — 정면만 보는 평면이면 둥근 몸에서 떠서 판자처럼 튀어나옴
  const facing = Math.atan2(knot[0], knot[2]);
  return (
    <group position={[knot[0], knot[1], knot[2]]} rotation={[0, facing, 0]} scale={RIBBON_SCALE}>
      {/* 가닥 — 매듭 아래에서 시작, 바깥쪽으로 살짝 벌어짐 */}
      <group rotation={[-tailTilt, 0, 0]}>
        {/* 둘 다 매듭 가운데 뒤에서 좁게 시작 — 매듭 밑에서 흘러나오는 것처럼, 옆으로 삐져나오지 않게 */}
        <mesh position={[-0.003, 0.002, -0.006]} rotation={[0, 0, -0.08]}>
          <extrudeGeometry args={[longTail, RIBBON_EXTRUDE]} />
          <Soft color={accent} />
        </mesh>
        <mesh position={[0.003, 0.002, -0.004]} rotation={[0, 0, 0.1]}>
          <extrudeGeometry args={[shortTail, RIBBON_EXTRUDE]} />
          <Soft color={accent} glow={0.22} />
        </mesh>
      </group>
      <mesh position={[0, 0, -0.002]}>
        <extrudeGeometry args={[RIBBON_LOOP, RIBBON_EXTRUDE]} />
        <Soft color={accent} />
      </mesh>
      <mesh position={[0, 0, 0.004]}>
        <extrudeGeometry args={[RIBBON_KNOT, RIBBON_EXTRUDE]} />
        <Soft color={accent} glow={0.2} />
      </mesh>
    </group>
  );
}

export default function Character({
  gender,
  color,
  speed = 0,
  speedRef,
  position = [0, 0, 0],
  rotationY = 0,
  timeOffset = 0,
  eating = false,
  food = "mandu",
  emoteRef,
}: CharacterProps): React.ReactNode {
  const body = useRef<Group>(null);
  const leftLeg = useRef<Group>(null);
  const rightLeg = useRef<Group>(null);
  const leftArm = useRef<Group>(null);
  const rightArm = useRef<Group>(null);
  const skirt = useRef<Group>(null);
  const mouth = useRef<Mesh>(null);
  const foodGroup = useRef<Group>(null);
  /** 0(평소)~1(먹는 자세) — 팔이 부드럽게 올라가고 내려가게 */
  const eatBlend = useRef<number>(0);
  /** 이모트: 마지막으로 본 신호 key · 시작 시각 · 종류 · 하트 진행(초, 하트 아닐 땐 −1) */
  const emoteKey = useRef<number | null>(null);
  const emoteStart = useRef<number | null>(null);
  const emoteId = useRef<EmoteId | null>(null);
  const heartTime = useRef<number>(-1);
  const male = gender === "male";

  useFrame(({ clock }, delta): void => {
    const time = clock.elapsedTime + timeOffset;
    eatBlend.current += ((eating ? 1 : 0) - eatBlend.current) * Math.min(1, delta * 7);
    const b = eatBlend.current;
    const pose = walkPose(time, speedRef ? speedRef.current : speed);
    if (body.current) body.current.position.y = pose.bob;
    if (gender === "female") {
      // 치마 안 다리를 돌리면 신발이 뜨거나 땅에 박혀서, 신발을 앞뒤로만 밀어 걸음처럼 보이게
      if (leftLeg.current) leftLeg.current.position.z = pose.leg * 0.07;
      if (rightLeg.current) rightLeg.current.position.z = -pose.leg * 0.07;
    } else {
      if (leftLeg.current) leftLeg.current.rotation.x = pose.leg;
      if (rightLeg.current) rightLeg.current.rotation.x = -pose.leg;
    }
    // 먹을 땐 두 팔을 앞으로 들어 올려 양손을 입 앞에 모음 (씹을 때 손도 살짝 따라 움직임)
    const open = mouthOpen(clock.elapsedTime, eating);
    const lift = EAT_ARM_X + open * 0.08;
    if (leftArm.current) {
      leftArm.current.rotation.x = pose.arm * (1 - b) + lift * b;
      leftArm.current.rotation.z = -EAT_ARM_IN * b;
    }
    if (rightArm.current) {
      rightArm.current.rotation.x = -pose.arm * (1 - b) + lift * b;
      rightArm.current.rotation.z = EAT_ARM_IN * b;
    }
    if (foodGroup.current) foodGroup.current.visible = b > 0.6;

    // 이모트 — 먹는 중엔 안 함, 걷기 시작하면 끝, 정해진 시간이 지나면 끝
    const signal = emoteRef?.current ?? null;
    // 처음 그릴 때 이미 있던 신호(다시 그려져 생긴 옛 이모트)는 재생하지 않고 본 것으로만 표시
    if (emoteKey.current === null) emoteKey.current = signal?.key ?? 0;
    if (signal && signal.key !== emoteKey.current) {
      emoteKey.current = signal.key;
      emoteStart.current = clock.elapsedTime;
      emoteId.current = signal.id;
    }
    let lean = 0;
    let kneel = 0;
    let hop = 0;
    heartTime.current = -1;
    const id = emoteId.current;
    if (emoteStart.current !== null && id) {
      const t = clock.elapsedTime - emoteStart.current;
      const walking = (speedRef ? speedRef.current : speed) > 0.3;
      if (eating || walking || t > emoteSeconds(id)) {
        emoteStart.current = null;
      } else {
        const p = emotePose(id, t);
        const mix = (cur: number, target: number): number => cur + (target - cur) * p.weight;
        if (p.leftArm && leftArm.current) {
          leftArm.current.rotation.x = mix(leftArm.current.rotation.x, p.leftArm.x);
          leftArm.current.rotation.z = mix(leftArm.current.rotation.z, p.leftArm.z);
        }
        if (p.rightArm && rightArm.current) {
          rightArm.current.rotation.x = mix(rightArm.current.rotation.x, p.rightArm.x);
          rightArm.current.rotation.z = mix(rightArm.current.rotation.z, p.rightArm.z);
        }
        lean = p.lean;
        kneel = p.kneel;
        hop = p.hop;
        if (id === "heart") heartTime.current = t;
      }
    }
    // 큰절 — 무릎 꿇으면(kneel) 몸이 내려앉고 다리가 뒤로 접힘, 허리 숙이기(lean)는 엉덩이를 축으로 앞으로 기울임.
    // 다리는 몸이 기운 만큼 반대로 돌려 세상 기준 같은 방향(서 있을 땐 수직, 꿇을 땐 뒤로 눕힘)을 유지
    if (body.current) {
      const hip = male ? MALE.hipY : FEMALE.hipY;
      body.current.rotation.x = lean;
      body.current.position.y = pose.bob + hop + hip * (1 - Math.cos(lean)) - hip * KNEEL_DROP * kneel;
      body.current.position.z = -hip * Math.sin(lean);
    }
    const fold = kneel * KNEEL_LEG_ANGLE - lean;
    if (leftLeg.current) leftLeg.current.rotation.x = (male ? pose.leg * (1 - kneel) : 0) + fold;
    if (rightLeg.current) rightLeg.current.rotation.x = (male ? -pose.leg * (1 - kneel) : 0) + fold;
    // 치마는 허리(위끝)를 축으로 밑단만 살랑 — 밑단을 축으로 돌리면 허리가 씰룩씰룩 흔들려 보임
    if (skirt.current) {
      skirt.current.rotation.z = pose.sway * 0.35;
      // 무릎 꿇어 앉을 땐 치마 밑단이 땅에 박히지 않게 — 허리가 내려앉은 만큼 세로로 납작해지고 옆으로 퍼져 바닥에 깔림
      const drop = FEMALE.hipY * KNEEL_DROP * kneel;
      const k = (SKIRT_HEIGHT - drop) / SKIRT_HEIGHT;
      const spread = 1 + (1 - k) * 0.5;
      skirt.current.scale.set(spread, k, spread);
    }
    if (mouth.current) mouth.current.scale.y = MOUTH_CLOSED + open * 0.9;
  });

  const torsoTop = male ? MALE.torsoTop : FEMALE.torsoTop;
  const hipY = male ? MALE.hipY : FEMALE.hipY;
  // 머리를 몸에 조금 묻어(8cm) 둥둥 떠 보이지 않게 — 턱 밑은 짧고 굵은 목으로 이음
  const headY = torsoTop + HEAD_R - HEAD_SINK;

  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      <group ref={body}>
        {/* 다리 — 엉덩이 높이에서 앞뒤로 흔듦 */}
        {[
          { ref: leftLeg, side: 1 },
          { ref: rightLeg, side: -1 },
        ].map(({ ref, side }) => (
          <group key={side} ref={ref} position={[side * (male ? 0.08 : 0.075), hipY, 0]}>
            {male && (
              <>
                {/* 통 넓은 바지(둥근 끝) + 발목 대님 */}
                <mesh position={[0, -0.13, 0]}>
                  <capsuleGeometry args={[0.078, 0.09, 6, 12]} />
                  <Soft color={color.bottom} />
                </mesh>
                <mesh position={[0, -0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.055, 0.015, 6, 14]} />
                  <Soft color={color.accent} />
                </mesh>
              </>
            )}
            {/* 둥근 신 (여자는 꽃신 — 포인트 색, 치마 밑단 앞으로 앞코만 나오게) */}
            <mesh position={[0, -hipY + 0.045, male ? 0.035 : 0.27]} scale={[0.92, 0.6, 1.35]}>
              <sphereGeometry args={[0.068, 14, 10]} />
              <Soft color={male ? SHOE_MALE : color.accent} />
            </mesh>
          </group>
        ))}

        {/* 치마 — 가슴에서 묶어 아래로 볼록하게 퍼짐 */}
        {!male && (
          <group ref={skirt} position={[0, FEMALE.skirtY + SKIRT_HEIGHT, 0]}>
            <mesh position={[0, -SKIRT_HEIGHT, 0]}>
              <latheGeometry args={[SKIRT, 28]} />
              <Soft color={color.bottom} />
            </mesh>
          </group>
        )}

        {/* 저고리 — 어깨가 둥글게 내려옴 */}
        <mesh position={[0, male ? MALE.torsoY : FEMALE.torsoY, 0]}>
          <latheGeometry args={[male ? MALE_TOP : FEMALE_TOP, 28]} />
          <Soft color={color.top} />
        </mesh>
        {/* 짧고 굵은 목 — 정면에선 턱에 가려 거의 안 보이고, 옆에서 봐도 머리와 몸이 끊기지 않게 */}
        <mesh position={[0, torsoTop + 0.02, 0]}>
          <cylinderGeometry args={[0.085, 0.095, 0.1, 16]} />
          <Soft color={SKIN} glow={0.35} />
        </mesh>
        {/* 동정(흰 깃) — 목둘레 둥근 테 */}
        <mesh position={[0, torsoTop - 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.1, 0.022, 8, 20]} />
          <Soft color={COLLAR} glow={0.2} />
        </mesh>
        {/* V자 깃 — 목둘레에서 내려와 가슴에서 겹침. 색 깃(치마·바지 색) 위에 흰 동정 */}
        {COLLAR_PIECES[gender].map(({ geometry, kind }, i) => {
          const c = kind === "gi" ? color.bottom : COLLAR;
          return (
            <mesh key={i} geometry={geometry} position={[0, male ? MALE.torsoY : FEMALE.torsoY, 0]}>
              <meshLambertMaterial color={c} emissive={c} emissiveIntensity={kind === "gi" ? 0.3 : 0.2} side={DoubleSide} />
            </mesh>
          );
        })}
        {/* 매듭 위치는 몸통 앞쪽 가운데 가까이 — V자 깃 띠(겉면에서 최대 약 1cm)보다 앞에 오게 겉면에서 약 2cm 띄움 */}
        {male ? (
          <Goreum knot={[-0.04, 0.5, 0.212]} gender="male" tailTilt={0.03} accent={color.accent} />
        ) : (
          <Goreum knot={[-0.04, 0.53, 0.18]} gender="female" tailTilt={0.42} accent={color.accent} />
        )}

        {/* 팔 — 둥근 어깨에서 앞뒤로 흔듦, 끝이 둥근 소매 + 손 */}
        {[
          { ref: leftArm, side: 1 },
          { ref: rightArm, side: -1 },
        ].map(({ ref, side }) => (
          <group key={side} ref={ref} position={[side * (male ? 0.19 : 0.165), torsoTop - 0.075, 0]}>
            <group rotation={[0, 0, side * 0.2]}>
              <mesh position={[0, -0.1, 0]}>
                <capsuleGeometry args={[0.05, 0.12, 6, 12]} />
                <Soft color={color.top} />
              </mesh>
              <mesh position={[0, -0.205, 0]}>
                <sphereGeometry args={[0.05, 14, 10]} />
                <Soft color={SKIN} glow={0.35} />
              </mesh>
            </group>
          </group>
        ))}

        {/* 먹는 중 양손에 든 음식 (손이 다 올라왔을 때만 보임) */}
        {/* 팔이 짧아 입까지는 안 닿으니 턱 바로 앞에 들고 먹음 */}
        <group ref={foodGroup} position={[0, torsoTop - 0.01, 0.26]} visible={false}>
          <EatFood kind={food} eating={eating} />
        </group>
        <Head y={headY} gender={gender} accent={color.accent} mouthRef={mouth} />
        <EmoteHearts timeRef={heartTime} baseY={headY + HEAD_R + 0.1} />
      </group>
    </group>
  );
}
