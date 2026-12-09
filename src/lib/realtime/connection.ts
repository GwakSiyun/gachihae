// 마을 실시간 연결 (Ably) — 내 위치를 보내고 다른 사람 위치·이름을 받는다. 브라우저 전용.
// 접속 토큰은 /api/ably-token 에서 받는다(비밀 키는 서버에만). 토큰을 못 받으면(키 미설정·오프라인) 조용히 혼자 있는 마을로 둔다.
import type { Message, PresenceMessage, PubSubClient, RealtimeChannel } from "@ably/pubsub-device";
import { setEmoteSender } from "../emotes/emoteState";
import { parseEmote } from "../emotes/emotes";
import { playerState } from "../player/playerState";
import type { PlayerProfile } from "../player/profile";
import { applyEmote, applyPose, clearPeers, parsePeerProfile, parsePose, removePeer, upsertPeer } from "./peers";

export const VILLAGE_CHANNEL = "village";
/**
 * 위치를 보내는 간격(ms) — 움직일 때만. 받는 쪽은 INTERP_DELAY_MS 늦게 이어 그려서 이 간격이어도 부드러움.
 * Ably 무료 한도(채널 발행 50개/초·시간당 25만 개·월 600만 개)에 맞춰 느리게 — 보낸 1개는 받는 사람 수만큼 또 세어진다.
 */
const SEND_INTERVAL_MS = 1000;
/** 안 움직이면 이 간격마다 한 번만 보냄 (막 들어온 사람에게는 아래 JOIN 응답으로 바로 알려 줌) */
const HEARTBEAT_MS = 15000;
/** 새로 들어온 사람에게 내 자리를 알려 주는 최소 간격 — 한꺼번에 여럿 들어와도 폭주하지 않게 */
const JOIN_REPLY_MIN_MS = 500;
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

    let lastSent = { x: Number.NaN, z: Number.NaN, f: Number.NaN };
    let lastAt = 0;
    const sendPos = (now: number): void => {
      lastSent = { x: playerState.x, z: playerState.z, f: playerState.facing };
      lastAt = now;
      void channel.publish("pos", { x: round(lastSent.x), z: round(lastSent.z), f: round(lastSent.f) });
    };
    let lastJoinReply = 0;

    const onPresence = (m: PresenceMessage): void => {
      if (m.clientId === selfId()) return;
      // 새로 들어온 사람은 내 자리를 모르니 바로 한 번 알려 준다 (안 움직이는 사람은 15초에 한 번만 보내므로)
      if (m.action === "enter" && channel.state === "attached") {
        const now = Date.now();
        if (now - lastJoinReply >= JOIN_REPLY_MIN_MS) {
          lastJoinReply = now;
          sendPos(now);
        }
      }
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

    timer = setInterval((): void => {
      if (channel.state !== "attached") return;
      const now = Date.now();
      const moved =
        Math.hypot(playerState.x - lastSent.x, playerState.z - lastSent.z) > MOVE_EPSILON ||
        Math.abs(playerState.facing - lastSent.f) > MOVE_EPSILON ||
        Number.isNaN(lastSent.x);
      if (!moved && now - lastAt < HEARTBEAT_MS) return;
      sendPos(now);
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
