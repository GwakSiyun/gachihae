// 실시간 접속 토큰 — 비밀 키(ABLY_API_KEY)는 서버에만 두고, 브라우저엔 `village` 채널만 쓸 수 있는 1시간짜리 토큰만 준다.
// 키가 없으면(로컬·미설정) 503 — 클라이언트는 실시간 없이 혼자 있는 마을로 동작한다.
import { createHttpClient } from "@ably/pubsub-server";
import { connection } from "next/server";

const TOKEN_TTL_MS = 60 * 60 * 1000;

export async function GET(): Promise<Response> {
  await connection(); // 요청마다 새 토큰 — 빌드 때 미리 만들어 두지 않게
  const key = process.env.ABLY_API_KEY;
  if (!key) return Response.json({ error: "realtime-disabled" }, { status: 503 });
  try {
    const rest = createHttpClient({ key });
    const request = await rest.auth.createTokenRequest({
      clientId: `v-${crypto.randomUUID()}`,
      ttl: TOKEN_TTL_MS,
      capability: { village: ["publish", "subscribe", "presence"] },
    });
    return Response.json(request, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "token-failed" }, { status: 502 });
  }
}
