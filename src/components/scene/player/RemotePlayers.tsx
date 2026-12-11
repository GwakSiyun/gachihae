"use client";

// 같은 마을에 있는 다른 사람들 — 목록(들고 남)만 React, 위치·방향은 매 프레임 저장소에서 읽어 ref 로 반영.
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { CanvasTexture, LinearFilter, type Group } from "three";
import type { EmoteSignal } from "@/lib/emotes/emotes";
import { getPeer, getPeerRoster, getServerPeerRoster, stepPeer, subscribePeers, type Peer } from "@/lib/realtime/peers";
import Character from "../character/Character";
import { hanbokColorById } from "../character/characterLook";
import { walkHeight } from "../village/walkable";
import { NO_OCCLUDE } from "./cameraOcclusion";
import { PLAYER_SCALE } from "./PlayerController";

/** 한꺼번에 그리는 최대 인원 — 넘치면 먼저 들어온 사람부터 */
const MAX_REMOTE = 30;
/** 이름표 높이(m) · 크기 */
const TAG_Y = 1.9;
const TAG_HEIGHT = 0.16;

/** 이름표 — 글자를 캔버스에 그려 항상 화면을 보는 판으로 */
function NameTag({ name }: { name: string }): React.ReactNode {
  const { texture, aspect } = useMemo(() => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const font = "600 44px sans-serif";
    let width = 160;
    if (ctx) {
      ctx.font = font;
      width = Math.ceil(ctx.measureText(name).width) + 48;
    }
    canvas.width = width;
    canvas.height = 72;
    if (ctx) {
      ctx.font = font;
      ctx.fillStyle = "rgba(20, 18, 40, 0.62)";
      ctx.beginPath();
      ctx.roundRect(0, 0, width, 72, 36);
      ctx.fill();
      ctx.fillStyle = "#fff6e5";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(name, width / 2, 38);
    }
    const t = new CanvasTexture(canvas);
    t.minFilter = LinearFilter;
    return { texture: t, aspect: width / 72 };
  }, [name]);

  useEffect((): (() => void) => (): void => texture.dispose(), [texture]);

  return (
    <sprite position={[0, TAG_Y, 0]} scale={[TAG_HEIGHT * aspect, TAG_HEIGHT, 1]} renderOrder={10}>
      <spriteMaterial map={texture} transparent depthTest={false} />
    </sprite>
  );
}

function RemotePlayer({ peer }: { peer: Peer }): React.ReactNode {
  const body = useRef<Group>(null);
  const speed = useRef<number>(0);
  const shownY = useRef<number>(0);
  const emote = useRef<EmoteSignal | null>(null);

  useFrame((_, rawDelta): void => {
    const live = getPeer(peer.id);
    const g = body.current;
    if (!live || !g) return;
    stepPeer(live, Math.min(0.05, rawDelta));
    g.visible = live.placed;
    // 서 있을 수 없는 자리(계산 오차)면 직전 높이를 유지
    const y = walkHeight(live.x, live.z) ?? shownY.current;
    shownY.current += (y - shownY.current) * Math.min(1, rawDelta * 14);
    g.position.set(live.x, shownY.current, live.z);
    g.rotation.y = live.facing;
    speed.current = live.speed;
    emote.current = live.emote;
  });

  return (
    <group ref={body} visible={false} userData={NO_OCCLUDE}>
      <group scale={PLAYER_SCALE}>
        <Character gender={peer.profile.gender} color={hanbokColorById(peer.profile.colorId)} speedRef={speed} emoteRef={emote} />
      </group>
      <NameTag name={peer.profile.name} />
    </group>
  );
}

export default function RemotePlayers(): React.ReactNode {
  const roster = useSyncExternalStore(subscribePeers, getPeerRoster, getServerPeerRoster);
  return (
    <>
      {roster.slice(0, MAX_REMOTE).map((p) => (
        <RemotePlayer key={`${p.id}|${p.profile.name}|${p.profile.gender}|${p.profile.colorId}`} peer={p} />
      ))}
    </>
  );
}
