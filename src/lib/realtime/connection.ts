// 마을 실시간 연결 (Ably) — 내 위치를 보내고 다른 사람 위치·이름을 받는다. 브라우저 전용.
// 접속 토큰은 /api/ably-token 에서 받는다(비밀 키는 서버에만). 토큰을 못 받으면(키 미설정·오프라인) 조용히 혼자 있는 마을로 둔다.
import type { Message, PresenceMessage, PubSubClient, RealtimeChannel } from "@ably/pubsub-device";
import { setEmoteSender } from "../emotes/emoteState";
import { parseEmote } from "../emotes/emotes";
import { playerState } from "../player/playerState";
import type { PlayerProfile } from "../player/profile";
import { applyEmote, applyPose, clearPeers, parsePeerProfile, parsePose, removePeer, upsertPeer } from "./peers";

export const VILLAGE_CHANNEL = "village";
/** 위치를 보내는 간격(ms) — 움직일 때만. 받는 쪽은 INTERP_DELAY_MS 늦게 이어 그려서 이 간격이어도 부드러움 */
const SEND_INTERVAL_MS = 200;
/** 안 움직여도 이 간격마다 한 번은 보냄 (막 들어온 사람이 내 자리를 알 수 있게) */
const HEARTBEAT_MS = 4000;
/** 이만큼 안 움직였으면 가만히 서 있는 것 */
const MOVE_EPSILON = 0.05;

function profileData(profile: PlayerProfile): { name: string; gender: string; colorId: string } {
  return { name: profile.nickname, gender: profile.gender, colorId: profile.colorId };
}

/** 마을에 접속. 돌려주는 함수를 부르면 연결을 끊고 다른 사람들을 지움. */
export function connectVillage(profile: PlayerProfile): () => void {
  let closed = false;
  let timer: ReturnType<typeof setInterval> | undefined;
  let client: PubSubClient | undefined;

  const start = async (): Promise<void> => {
    const { createClient } = await import("@ably/pubsub-device");
    if (closed) return;
    client = createClient({ authUrl: "/api/ably-token", autoConnect: true });
    const channel: RealtimeChannel = client.channels.get(VILLAGE_CHANNEL);
    const selfId = (): string | undefined => client?.auth.clientId;

    const onPresence = (m: PresenceMessage): void => {
      if (m.clientId === selfId()) return;
      if (m.action === "leave" || m.action === "absent") {
        removePeer(m.clientId);
        return;
      }
      const parsed = parsePeerProfile(m.data);
      if (parsed) upsertPeer(m.clientId, parsed);
    };
    const onPos = (m: Message): void => {
      if (!m.clientId || m.clientId === selfId()) return;
      const pose = parsePose(m.data);
      if (pose) applyPose(m.clientId, pose);
    };

    const onEmote = (m: Message): void => {
      if (!m.clientId || m.clientId === selfId()) return;
      const emote = parseEmote(m.data);
      if (emote) applyEmote(m.clientId, emote);
    };

    await channel.subscribe("pos", onPos);
    await channel.subscribe("emote", onEmote);
    await channel.presence.subscribe(onPresence);
    if (closed) return;
    await channel.presence.enter(profileData(profile));
    const members = await channel.presence.get();
    members.forEach(onPresence);

    setEmoteSender((id): void => {
      if (channel.state === "attached") void channel.publish("emote", { e: id });
    });

    let lastSent = { x: Number.NaN, z: Number.NaN, f: Number.NaN };
    let lastAt = 0;
    timer = setInterval((): void => {
      if (channel.state !== "attached") return;
      const now = Date.now();
      const moved =
        Math.hypot(playerState.x - lastSent.x, playerState.z - lastSent.z) > MOVE_EPSILON ||
        Math.abs(playerState.facing - lastSent.f) > MOVE_EPSILON ||
        Number.isNaN(lastSent.x);
      if (!moved && now - lastAt < HEARTBEAT_MS) return;
      lastSent = { x: playerState.x, z: playerState.z, f: playerState.facing };
      lastAt = now;
      void channel.publish("pos", { x: round(lastSent.x), z: round(lastSent.z), f: round(lastSent.f) });
    }, SEND_INTERVAL_MS);
  };

  start().catch((): void => {
    // 키 미설정·오프라인·토큰 실패 — 실시간 없이 혼자 있는 마을 그대로 (가짜 사람을 만들지 않음)
  });

  return (): void => {
    closed = true;
    if (timer) clearInterval(timer);
    setEmoteSender(null);
    clearPeers();
    try {
      client?.close();
    } catch {
      // 이미 끊김
    }
  };
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}
