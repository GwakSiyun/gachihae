// 같은 마을에 있는 다른 사람들 — 순수 로직 (받은 값 검사 · 부드럽게 따라가기 · 저장소). Ably 연결은 connection.ts.
// 위치처럼 매 프레임 쓰는 값은 React 상태가 아니라 이 저장소 객체를 3D 장면이 직접 읽는다. 사람이 들고 나는 것만 React 에 알림.
import { hanbokColorById, isGender, type Gender } from "../../components/scene/character/characterLook";
import { interpDelayFor } from "./sendPolicy";
import { emoteCoolingDown, type EmoteId, type EmoteSignal } from "../emotes/emotes";
import { checkNickname } from "../wishes/moderation";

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
  /** 보낸 사람 기기 시계로 보낸 시각(ms) — 있으면 받은 시각 대신 이걸로 간격을 맞춤 (통신 흔들림 제거). 없는 옛 메시지는 받은 시각 */
  sentAt?: number;
}

/** 위치를 받은 시각(ms)과 그 값 */
export interface PoseSnapshot extends PeerPose {
  at: number;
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
  /** 최근에 받은 위치들(받은 시각 순) — 조금 과거 시각의 위치를 앞뒤 두 값 사이에서 이어 그림 */
  snaps: PoseSnapshot[];
  /** 최근 (받은 시각 − 보낸 시각) 값들 — 가장 작은 값이 "통신이 가장 빨랐던 때"라 그걸 기준으로 보낸 시각을 내 시계로 옮긴다 */
  offsets: number[];
  /** 마지막으로 받은 이모트 신호 (key 가 바뀌면 처음부터 다시) — 3D 가 매 프레임 읽음 */
  emote: EmoteSignal | null;
  /** 마지막 이모트를 받은 시각(ms) — 받는 쪽 도배 방지 */
  emoteAt: number | null;
  /** 위치를 한 번이라도 받았는지 — 받기 전엔 그리지 않음 (엉뚱한 자리에 서 있지 않게) */
  placed: boolean;
}

/** 마을 밖 값은 버림 — 마을 반지름보다 넉넉한 한도 */
const WORLD_LIMIT = 200;
/**
 * 받은 위치를 이만큼(ms) 늦게 그림 — 위치는 일정 간격으로 오므로, 바로 그리면 도착할 때마다 순간이동했다 멈추는 "뿅뿅"으로 보인다.
 * 조금 과거를 그리면 늘 앞뒤 두 위치가 있어 그 사이를 일정한 속도로 이어 그릴 수 있다.
 * 이 값은 가장 부드러운 경우(사람이 적어 0.2초마다 올 때)의 기본값이고, 사람이 많아 보내는 간격이 길어지면 sendPolicy.interpDelayFor 에 맞춰 늘어난다.
 */
export const INTERP_DELAY_MS = 450;
/** 지연을 바꿀 때 한꺼번에 바꾸면 움직임이 튀므로 1초에 이만큼(ms)씩만 옮긴다 */
const DELAY_SLEW_MS_PER_SEC = 500;
let currentDelay = INTERP_DELAY_MS;
let delayAt = 0;

/** 지금 쓸 지연 — 방 인원에 맞춘 목표 쪽으로 서서히 옮겨 감 */
function interpDelayNow(now: number, playerCount: number): number {
  const target = interpDelayFor(playerCount);
  const elapsed = delayAt === 0 ? 0 : Math.min(0.25, Math.max(0, (now - delayAt) / 1000));
  delayAt = now;
  const step = DELAY_SLEW_MS_PER_SEC * elapsed;
  currentDelay = currentDelay < target ? Math.min(target, currentDelay + step) : Math.max(target, currentDelay - step);
  return currentDelay;
}
/** 이 거리(m)보다 멀리 떨어진 두 위치 사이는 이어 그리지 않고 바로 옮김 (끊겼다 돌아왔을 때 벽·강을 가로지르지 않게) */
const SNAP_DISTANCE = 6;
/** 보관하는 위치 개수 */
const MAX_SNAPS = 12;
/** 시계 차이를 재는 데 쓰는 최근 메시지 수 */
const OFFSET_WINDOW = 30;
/** 이만큼(m/s) 움직이면 걷기 1 */
const FULL_WALK_SPEED = 3.2;

export function parsePose(data: unknown): PeerPose | null {
  if (typeof data !== "object" || data === null) return null;
  const o = data as Record<string, unknown>;
  const { x, z, f, t } = o;
  if (typeof x !== "number" || typeof z !== "number" || typeof f !== "number") return null;
  if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(f)) return null;
  if (Math.abs(x) > WORLD_LIMIT || Math.abs(z) > WORLD_LIMIT) return null;
  const sentAt = typeof t === "number" && Number.isFinite(t) && t > 0 ? t : undefined;
  return sentAt === undefined ? { x, z, facing: f } : { x, z, facing: f, sentAt };
}

/** 이름이 길이·개인정보·금지어 검사에 걸리면 대신 보여 줄 이름 — 사람은 그대로 보이고 이름만 바뀜 */
export const FALLBACK_PEER_NAME = "새해 손님";

export function parsePeerProfile(data: unknown): PeerProfile | null {
  if (typeof data !== "object" || data === null) return null;
  const o = data as Record<string, unknown>;
  if (typeof o.name !== "string" || !isGender(o.gender)) return null;
  // 남이 보낸 이름은 믿지 않고 닉네임 검사(정리·2~10자·개인정보·금지어)를 서버 소원과 같은 규칙으로 다시 한다
  const checked = checkNickname(o.name);
  const name = checked.ok ? checked.nickname : FALLBACK_PEER_NAME;
  return { name, gender: o.gender, colorId: hanbokColorById(typeof o.colorId === "string" ? o.colorId : "").id };
}

/** 각도 차이를 -π ~ π 로 */
function angleDiff(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function far(p: PoseSnapshot, q: PoseSnapshot): boolean {
  return Math.hypot(q.x - p.x, q.z - p.z) > SNAP_DISTANCE;
}

function hermiteWeights(k: number): { h00: number; h10: number; h01: number; h11: number } {
  const k2 = k * k;
  const k3 = k2 * k;
  return { h00: 2 * k3 - 3 * k2 + 1, h10: k3 - 2 * k2 + k, h01: -2 * k3 + 3 * k2, h11: k3 - k2 };
}

/** 지금 시각 now(ms)에 그릴 위치 — 이미 받은 위치들 중 (now − 지연) 시각 앞뒤 두 값 사이를 이음 */
export function poseAt(snaps: readonly PoseSnapshot[], now: number, delay: number = INTERP_DELAY_MS): PeerPose | null {
  const first = snaps[0];
  const last = snaps[snaps.length - 1];
  if (!first || !last) return null;
  const t = now - delay;
  if (t <= first.at) return first;
  if (t >= last.at) return last; // 새 위치가 아직 안 옴 (멈췄거나 늦음) — 제자리 유지
  for (let i = snaps.length - 1; i > 0; i--) {
    const b = snaps[i];
    const a = snaps[i - 1];
    if (!a || !b || t < a.at) continue;
    if (Math.hypot(b.x - a.x, b.z - a.z) > SNAP_DISTANCE) return b;
    const k = (t - a.at) / Math.max(1, b.at - a.at);
    const before = snaps[i - 2];
    const after = snaps[i + 1];
    const h = hermiteWeights(k);
    const dt = Math.max(1, b.at - a.at);
    const tan = (axis: "x" | "z", from: PoseSnapshot, to: PoseSnapshot): number => (to[axis] - from[axis]) / Math.max(1, to.at - from.at);
    // 두 위치 사이 속도를 앞뒤 위치로 맞춰 꺾이는 곳에서도 속도가 끊기지 않게 곡선으로 이음 (직선으로만 이으면 1초마다 속도가 바뀌어 끊겨 보임)
    const ma = (axis: "x" | "z"): number => (before && !far(before, a) ? tan(axis, before, b) : tan(axis, a, b));
    const mb = (axis: "x" | "z"): number => (after && !far(b, after) ? tan(axis, a, after) : tan(axis, a, b));
    const at = (axis: "x" | "z"): number => h.h00 * a[axis] + h.h10 * dt * ma(axis) + h.h01 * b[axis] + h.h11 * dt * mb(axis);
    return { x: at("x"), z: at("z"), facing: a.facing + angleDiff(a.facing, b.facing) * k };
  }
  return last;
}

/** 한 프레임(dt 초): 그릴 위치를 구하고 걷는 빠르기도 계산 */
export function stepPeer(peer: Peer, dt: number, now: number = Date.now()): void {
  if (!peer.placed) return;
  const pose = poseAt(peer.snaps, now, interpDelayNow(now, peers.size + 1));
  if (!pose) return;
  const moved = Math.hypot(pose.x - peer.x, pose.z - peer.z);
  peer.x = pose.x;
  peer.z = pose.z;
  peer.facing = pose.facing;
  const walk = moved > SNAP_DISTANCE ? 0 : Math.min(1, moved / Math.max(1e-4, dt) / FULL_WALK_SPEED);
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
  peers.set(id, { id, profile, x: 0, z: 0, facing: 0, speed: 0, snaps: [], offsets: [], emote: null, emoteAt: null, placed: false });
  notify();
}

/**
 * 위치가 "언제 것"인지 내 시계로 정한다. 받은 시각을 그대로 쓰면 통신이 늦거나 몰려 도착할 때 간격이 들쭉날쭉해져 움직임이 울퉁불퉁하다.
 * 보낸 시각(보낸 기기 시계)에 "가장 빨랐던 통신 시간"을 더하면 두 기기 시계가 달라도 간격은 보낸 그대로 고르다.
 */
export function stampPose(peer: Peer, sentAt: number | undefined, recvAt: number): number {
  if (sentAt === undefined) return recvAt;
  peer.offsets.push(recvAt - sentAt);
  if (peer.offsets.length > OFFSET_WINDOW) peer.offsets.shift();
  const stamped = sentAt + Math.min(...peer.offsets);
  const last = peer.snaps[peer.snaps.length - 1];
  // 시간은 거꾸로 가지 않게 (순서가 바뀌어 온 메시지)
  return last && stamped <= last.at ? last.at + 1 : stamped;
}

export function applyPose(id: string, pose: PeerPose, now: number = Date.now()): void {
  const peer = peers.get(id);
  if (!peer) return; // 아직 누구인지 모르는 사람 — 이름(presence)이 오면 다음 위치부터 반영
  peer.snaps.push({ ...pose, at: stampPose(peer, pose.sentAt, now) });
  if (peer.snaps.length > MAX_SNAPS) peer.snaps.shift();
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
