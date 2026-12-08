// 같은 마을에 있는 다른 사람들 — 순수 로직 (받은 값 검사 · 부드럽게 따라가기 · 저장소). Ably 연결은 connection.ts.
// 위치처럼 매 프레임 쓰는 값은 React 상태가 아니라 이 저장소 객체를 3D 장면이 직접 읽는다. 사람이 들고 나는 것만 React 에 알림.
import { hanbokColorById, isGender, type Gender } from "../../components/scene/character/characterLook";
import { emoteCoolingDown, type EmoteId, type EmoteSignal } from "../emotes/emotes";
import { NICKNAME_MAX } from "../player/profile";

export interface PeerProfile {
  name: string;
  gender: Gender;
  colorId: string;
}

/** 위치 메시지 — 남이 보낸 값이라 믿지 않고 검사한다 */
export interface PeerPose {
  x: number;
  z: number;
  facing: number;
}

export interface Peer {
  id: string;
  profile: PeerProfile;
  /** 화면에 그리는 값 (목표를 부드럽게 따라감) */
  x: number;
  z: number;
  facing: number;
  /** 0 서 있음 ~ 1 걷기 — 걷기 동작용 */
  speed: number;
  /** 마지막으로 위치를 받은 값 (목표) */
  targetX: number;
  targetZ: number;
  targetFacing: number;
  /** 마지막으로 받은 이모트 신호 (key 가 바뀌면 처음부터 다시) — 3D 가 매 프레임 읽음 */
  emote: EmoteSignal | null;
  /** 마지막 이모트를 받은 시각(ms) — 받는 쪽 도배 방지 */
  emoteAt: number | null;
  /** 위치를 한 번이라도 받았는지 — 받기 전엔 그리지 않음 (엉뚱한 자리에 서 있지 않게) */
  placed: boolean;
}

/** 마을 밖 값은 버림 — 마을 반지름보다 넉넉한 한도 */
const WORLD_LIMIT = 200;
/** 목표를 따라가는 빠르기 (클수록 빨리 붙음) */
const FOLLOW_RATE = 10;
/** 이 거리(m)보다 멀리 떨어지면 따라가지 않고 바로 옮김 (끊겼다 돌아왔을 때) */
const SNAP_DISTANCE = 6;
/** 이만큼(m/s) 움직이면 걷기 1 */
const FULL_WALK_SPEED = 3.2;

export function parsePose(data: unknown): PeerPose | null {
  if (typeof data !== "object" || data === null) return null;
  const o = data as Record<string, unknown>;
  const { x, z, f } = o;
  if (typeof x !== "number" || typeof z !== "number" || typeof f !== "number") return null;
  if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(f)) return null;
  if (Math.abs(x) > WORLD_LIMIT || Math.abs(z) > WORLD_LIMIT) return null;
  return { x, z, facing: f };
}

/** 안 보이는 제어·방향·공백 문자 (U+0000~001F, 007F, 200B~200F, 2028~202E, 2066~2069, FEFF) */
const INVISIBLE = new RegExp("[\\u0000-\\u001f\\u007f\\u200b-\\u200f\\u2028-\\u202e\\u2066-\\u2069\\ufeff]", "g");

export function parsePeerProfile(data: unknown): PeerProfile | null {
  if (typeof data !== "object" || data === null) return null;
  const o = data as Record<string, unknown>;
  if (typeof o.name !== "string" || !isGender(o.gender)) return null;
  // 보이지 않는 제어문자 제거 · 길이 제한 — 남이 보낸 이름이라 화면에 그대로 믿고 쓰지 않는다
  const name = Array.from(o.name.replace(INVISIBLE, "").trim())
    .slice(0, NICKNAME_MAX)
    .join("");
  if (!name) return null;
  return { name, gender: o.gender, colorId: hanbokColorById(typeof o.colorId === "string" ? o.colorId : "").id };
}

/** 각도 차이를 -π ~ π 로 */
function angleDiff(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** 한 프레임(dt 초)만큼 목표로 다가감 — 걷는 빠르기도 같이 계산 */
export function stepPeer(peer: Peer, dt: number): void {
  if (!peer.placed) return;
  const dx = peer.targetX - peer.x;
  const dz = peer.targetZ - peer.z;
  const dist = Math.hypot(dx, dz);
  const k = 1 - Math.exp(-FOLLOW_RATE * dt);
  let moved = 0;
  if (dist > SNAP_DISTANCE) {
    peer.x = peer.targetX;
    peer.z = peer.targetZ;
  } else {
    peer.x += dx * k;
    peer.z += dz * k;
    moved = Math.hypot(dx * k, dz * k);
  }
  peer.facing += angleDiff(peer.facing, peer.targetFacing) * k;
  const walk = Math.min(1, moved / Math.max(1e-4, dt) / FULL_WALK_SPEED);
  peer.speed += (walk - peer.speed) * Math.min(1, dt * 12);
}

// ── 저장소 ──
const peers = new Map<string, Peer>();
const listeners = new Set<() => void>();
const EMPTY: readonly Peer[] = [];
let roster: readonly Peer[] = EMPTY;

function notify(): void {
  roster = Array.from(peers.values());
  listeners.forEach((l) => l());
}

export function upsertPeer(id: string, profile: PeerProfile): void {
  const old = peers.get(id);
  if (old) {
    const same = old.profile.name === profile.name && old.profile.gender === profile.gender && old.profile.colorId === profile.colorId;
    old.profile = profile;
    if (!same) notify();
    return;
  }
  peers.set(id, { id, profile, x: 0, z: 0, facing: 0, speed: 0, targetX: 0, targetZ: 0, targetFacing: 0, emote: null, emoteAt: null, placed: false });
  notify();
}

export function applyPose(id: string, pose: PeerPose): void {
  const peer = peers.get(id);
  if (!peer) return; // 아직 누구인지 모르는 사람 — 이름(presence)이 오면 다음 위치부터 반영
  peer.targetX = pose.x;
  peer.targetZ = pose.z;
  peer.targetFacing = pose.facing;
  if (!peer.placed) {
    peer.x = pose.x;
    peer.z = pose.z;
    peer.facing = pose.facing;
    peer.placed = true;
  }
}

/** 다른 사람의 이모트 — 쿨타임 안에 또 오면 무시(도배 방지). 반영했으면 true */
export function applyEmote(id: string, emote: EmoteId, now: number = Date.now()): boolean {
  const peer = peers.get(id);
  if (!peer || emoteCoolingDown(peer.emoteAt, now)) return false;
  peer.emoteAt = now;
  peer.emote = { id: emote, key: (peer.emote?.key ?? 0) + 1 };
  return true;
}

export function removePeer(id: string): void {
  if (peers.delete(id)) notify();
}

export function clearPeers(): void {
  if (peers.size === 0) return;
  peers.clear();
  notify();
}

export function getPeer(id: string): Peer | undefined {
  return peers.get(id);
}

export function subscribePeers(cb: () => void): () => void {
  listeners.add(cb);
  return (): void => {
    listeners.delete(cb);
  };
}

/** 마을에 있는 사람들 목록 — 들고 날 때만 새 배열 */
export function getPeerRoster(): readonly Peer[] {
  return roster;
}

export function getServerPeerRoster(): readonly Peer[] {
  return EMPTY;
}
