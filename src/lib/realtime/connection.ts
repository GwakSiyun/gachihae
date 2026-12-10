// 마을 실시간 연결 (Ably) — 내 위치를 보내고 다른 사람 위치·이름을 받는다. 브라우저 전용.
// 접속 토큰은 /api/ably-token 에서 받는다(비밀 키는 서버에만). 토큰을 못 받으면(키 미설정·오프라인) 조용히 혼자 있는 마을로 둔다.
import type { Message, PresenceMessage, PubSubClient, RealtimeChannel } from "@ably/pubsub-device";
import { BELL_PLACE } from "@/components/scene/village/places";
import { bellVolumeFor, emitBellStrike, setBellSender, shouldPlayRemoteBell } from "../bell/bellStrike";
import { playBell } from "../bell/bellSound";
import { setEmoteSender } from "../emotes/emoteState";
import { parseEmote } from "../emotes/emotes";
import { playerState } from "../player/playerState";
import type { PlayerProfile } from "../player/profile";
import { addConnection, clearConnections, dropConnection, followPose } from "./peerConnections";
import { sendIntervalFor, shouldSendPose, type SentPose } from "./sendPolicy";
import { applyEmote, applyPose, clearPeers, getPeerRoster, parsePeerProfile, parsePose, removePeer, upsertPeer } from "./peers";

export const VILLAGE_CHANNEL = "village";
/** 보낼지 살피는 간격(ms) — 실제 전송 간격은 sendPolicy 가 정한다(평소 1초, 꺾을 땐 바로) */
const CHECK_INTERVAL_MS = 50;
/** 새로 들어온 사람에게 내 자리를 알려 주는 최소 간격 — 한꺼번에 여럿 들어와도 폭주하지 않게 */
const JOIN_REPLY_MIN_MS = 500;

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

    let last: SentPose = { x: Number.NaN, z: Number.NaN, f: Number.NaN, at: Number.NaN };
    const sendPos = (now: number): void => {
      last = { x: playerState.x, z: playerState.z, f: playerState.facing, at: now };
      void channel.publish("pos", { x: round(last.x), z: round(last.z), f: round(last.f), t: now });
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
        // 같은 사람이 탭을 여러 개 열었으면 하나가 나가도 남아 있어야 함 — 마지막 연결이 나갈 때만 지움
        if (dropConnection(m.clientId, m.connectionId)) removePeer(m.clientId);
        return;
      }
      addConnection(m.clientId, m.connectionId);
      const parsed = parsePeerProfile(m.data);
      if (parsed) upsertPeer(m.clientId, parsed);
    };
    const onPos = (m: Message): void => {
      if (!m.clientId || m.clientId === selfId()) return;
      const pose = parsePose(m.data);
      if (pose && followPose(m.clientId, m.connectionId ?? "", pose)) applyPose(m.clientId, pose);
    };

    const onEmote = (m: Message): void => {
      if (!m.clientId || m.clientId === selfId()) return;
      const emote = parseEmote(m.data);
      if (emote) applyEmote(m.clientId, emote);
    };

    // 남이 종을 쳤을 때 — 종이 움직이고, 내 위치에서 종까지 거리만큼 작게 소리 (너무 자주 오면 소리는 건너뜀)
    let lastBellSoundAt: number | null = null;
    const onBell = (m: Message): void => {
      if (!m.clientId || m.clientId === selfId()) return;
      emitBellStrike();
      const now = Date.now();
      if (!shouldPlayRemoteBell(lastBellSoundAt, now)) return;
      lastBellSoundAt = now;
      const distance = Math.hypot(playerState.x - BELL_PLACE.center[0], playerState.z - BELL_PLACE.center[1]);
      playBell(bellVolumeFor(distance));
    };

    await channel.subscribe("pos", onPos);
    await channel.subscribe("bell", onBell);
    await channel.subscribe("emote", onEmote);
    await channel.presence.subscribe(onPresence);
    if (closed) return;
    await channel.presence.enter(profileData(profile));
    const members = await channel.presence.get();
    members.forEach(onPresence);

    setEmoteSender((id): void => {
      if (channel.state === "attached") void channel.publish("emote", { e: id });
    });

    setBellSender((): void => {
      if (channel.state === "attached") void channel.publish("bell", {});
    });

    timer = setInterval((): void => {
      if (channel.state !== "attached") return;
      const now = Date.now();
      // 방에 사람이 많을수록 느리게 보냄 (사람 수 = 나 + 다른 사람들)
      const interval = sendIntervalFor(getPeerRoster().length + 1);
      if (!shouldSendPose(last, { x: playerState.x, z: playerState.z, f: playerState.facing }, now, interval)) return;
      sendPos(now);
    }, CHECK_INTERVAL_MS);
  };

  start().catch((): void => {
    // 키 미설정·오프라인·토큰 실패 — 실시간 없이 혼자 있는 마을 그대로 (가짜 사람을 만들지 않음)
  });

  return (): void => {
    closed = true;
    if (timer) clearInterval(timer);
    setEmoteSender(null);
    setBellSender(null);
    clearPeers();
    clearConnections();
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
