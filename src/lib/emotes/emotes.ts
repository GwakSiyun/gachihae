// 이모트(손 흔들기·하트·큰절) — 어떤 동작이 몇 초 동안 어떤 자세인지 계산하는 순수 함수와 값. (Character 가 이 자세를 팔·몸에 적용)

export type EmoteId = "wave" | "heart" | "bow";

export interface EmoteInfo {
  id: EmoteId;
  label: string;
  icon: string;
  /** 동작이 끝나는 시각(초) */
  seconds: number;
}

export const EMOTES: readonly EmoteInfo[] = [
  { id: "wave", label: "손 흔들기", icon: "👋", seconds: 2.2 },
  { id: "heart", label: "하트 만들기", icon: "❤️", seconds: 2.6 },
  { id: "bow", label: "절하기", icon: "🙇", seconds: 4 },
];

/** 같은 사람이 이모트를 이어서 하는 최소 간격(ms) — 버튼 연타·도배 방지. 받는 쪽도 같은 값으로 걸러냄 */
export const EMOTE_COOLDOWN_MS = 1500;

/** 무엇을(id) 언제(key 가 바뀔 때마다 처음부터) 하는지 — 3D 쪽이 매 프레임 읽는 신호 */
export interface EmoteSignal {
  id: EmoteId;
  key: number;
}

export function isEmoteId(value: unknown): value is EmoteId {
  return value === "wave" || value === "heart" || value === "bow";
}

export function emoteSeconds(id: EmoteId): number {
  return EMOTES.find((e) => e.id === id)?.seconds ?? 0;
}

/** 쿨타임이 남았는지 — lastAt: 마지막으로 한 시각(ms), 없으면 null */
export function emoteCoolingDown(lastAt: number | null, now: number): boolean {
  return lastAt !== null && now - lastAt < EMOTE_COOLDOWN_MS;
}

/** 네트워크로 받은 값 검사 — { e: "wave" } 모양만 */
export function parseEmote(data: unknown): EmoteId | null {
  if (typeof data !== "object" || data === null) return null;
  const e = (data as Record<string, unknown>).e;
  return isEmoteId(e) ? e : null;
}

export interface ArmTarget {
  /** 팔 회전 x (−면 앞·위로 올림, −π 가 번쩍 위) */
  x: number;
  /** 팔 회전 z (몸 쪽/바깥쪽 — 부호는 팔 방향별로 아래서 정함) */
  z: number;
}

export interface EmotePose {
  /** 0(평소 자세)~1(이모트 자세) — 시작·끝에서 부드럽게 오르내림 */
  weight: number;
  /** null 이면 그 팔은 걷기·서 있기 자세 그대로 */
  leftArm: ArmTarget | null;
  rightArm: ArmTarget | null;
  /** 허리 숙임(라디안, +가 앞으로) */
  lean: number;
  /** 0(서 있음)~1(무릎 꿇어 앉음) — 몸이 내려가고 다리가 뒤로 접힘 */
  kneel: number;
  /** 폴짝 높이(m) */
  hop: number;
}

const FADE_IN = 0.2;
const FADE_OUT = 0.25;
/** 팔 z: 왼팔(+x 쪽)은 −가 몸 쪽, 오른팔(−x 쪽)은 +가 몸 쪽 (먹기 자세와 같은 규칙) */
/** 하트: 팔이 짧아 머리 위까지 안 닿고 위로 올리면 얼굴에 파묻히므로, 가슴 앞으로 내밀어 손을 모음 */
const HEART_ARM_X = -1.6;
/** 큰절 허리 숙임 — 머리가 땅에 파묻히지 않을 만큼 (머리가 크다) */
const BOW_LEAN = 1.0;

function smooth(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

function envelope(t: number, seconds: number): number {
  return smooth(Math.min(t / FADE_IN, (seconds - t) / FADE_OUT));
}

const NONE: EmotePose = { weight: 0, leftArm: null, rightArm: null, lean: 0, kneel: 0, hop: 0 };

/** t: 이모트를 시작한 뒤 지난 초 */
export function emotePose(id: EmoteId, t: number): EmotePose {
  const seconds = emoteSeconds(id);
  if (t < 0 || t > seconds) return NONE;
  const weight = envelope(t, seconds);

  if (id === "wave") {
    // 오른손을 번쩍 들어 좌우로 흔듦 — 바깥쪽(−z)으로 벌려 올려야 손이 머리에 안 파묻힘
    const swing = Math.sin(t * 11) * 0.3;
    return { weight, leftArm: null, rightArm: { x: -2.55, z: -0.75 + swing }, lean: 0, kneel: 0, hop: 0 };
  }

  if (id === "heart") {
    // 두 손을 가슴 앞에 모아 하트를 만들고(머리 위로 떠오르는 하트는 EmoteHearts) 콩콩 뛰며 살짝 오므렸다 폄
    const pulse = Math.sin(t * 7) * 0.05;
    return {
      weight,
      leftArm: { x: HEART_ARM_X, z: -0.6 + pulse },
      rightArm: { x: HEART_ARM_X, z: 0.6 - pulse },
      lean: 0,
      kneel: 0,
      hop: Math.max(0, Math.sin(t * 7)) * 0.04,
    };
  }

  // bow — 큰절(세배): 무릎 꿇고 앉아(0.7초) → 두 손을 바닥에 짚고 엎드려 이마를 숙임(0.8초) → 잠깐 머무름 → 몸을 펴고(0.7초) → 일어남(0.7초)
  const kneel = Math.min(smooth(t / 0.7), smooth((seconds - t) / 0.7));
  const lean = BOW_LEAN * Math.min(smooth((t - 0.7) / 0.8), smooth((seconds - 0.7 - t) / 0.7));
  // 몸이 기울어도 팔이 세상 기준으로 같은 방향(앞쪽 아래, 숙일수록 앞으로 뻗어 바닥을 짚음)을 향하게 기운 만큼 반대로 돌림
  const armX = -(0.3 + 0.6 * (lean / BOW_LEAN)) - lean;
  return {
    weight,
    leftArm: { x: armX, z: -0.3 },
    rightArm: { x: armX, z: 0.3 },
    lean,
    kneel,
    hop: 0,
  };
}
