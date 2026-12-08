"use client";

// 마을 실시간 연결을 켜고 끄는 보이지 않는 컴포넌트 — 캐릭터를 정한 뒤(프로필 있음)에만 접속.
import { useEffect } from "react";
import { connectVillage } from "@/lib/realtime/connection";
import { useProfile } from "@/lib/player/profile";

export default function RealtimeBridge(): React.ReactNode {
  const { profile } = useProfile();
  const nickname = profile?.nickname;
  const gender = profile?.gender;
  const colorId = profile?.colorId;

  useEffect((): (() => void) | void => {
    if (!nickname || !gender || colorId === undefined) return;
    return connectVillage({ nickname, gender, colorId });
  }, [nickname, gender, colorId]);

  return null;
}
