// 실시간 접속 토큰 — 비밀 키(ABLY_API_KEY)는 서버에만 두고, 브라우저엔 `village` 채널만 쓸 수 있는 1시간짜리 토큰만 준다.
// 키가 없으면(로컬·미설정) 503 — 클라이언트는 실시간 없이 혼자 있는 마을로 동작한다.
import { createHttpClient } from "@ably/pubsub-server";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { TOKEN_LIMIT, TOKEN_WINDOW_MS, clientIpOf, createRateLimiter } from "@/lib/realtime/tokenLimit";

const TOKEN_TTL_MS = 60 * 60 * 1000;
// 브라우저마다 고정된 접속 id — 새로고침할 때마다 새 사람으로 세어지면 Ably 월간 사용자(MAU) 한도(무료 500명)가 금방 찬다.
// 쿠키에는 무작위 값만 들어 있고 개인 정보와 연결되지 않는다 (소원 익명 쿠키 gh_aid 와 별개).
const REALTIME_ID_COOKIE = "gh_rid";
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;
// 같은 IP가 짧은 시간에 토큰을 너무 많이 받는 것을 막음 (인스턴스당 — 자세한 설명은 tokenLimit.ts)
const limiter = createRateLimiter(TOKEN_LIMIT, TOKEN_WINDOW_MS);

export async function GET(request: Request): Promise<Response> {
  await connection(); // 요청마다 새 토큰 — 빌드 때 미리 만들어 두지 않게
  const key = process.env.ABLY_API_KEY;
  if (!key) return Response.json({ error: "realtime-disabled" }, { status: 503 });
  const ip = clientIpOf(request.headers.get("x-forwarded-for"), request.headers.get("x-real-ip"));
  const limited = limiter.check(ip, Date.now());
  if (!limited.ok) {
    return Response.json(
      { error: "too-many-requests" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec), "Cache-Control": "no-store" } },
    );
  }
  try {
    const cookieStore = await cookies();
    let id = cookieStore.get(REALTIME_ID_COOKIE)?.value;
    if (!id || !/^[0-9a-f-]{36}$/.test(id)) {
      id = crypto.randomUUID();
      cookieStore.set(REALTIME_ID_COOKIE, id, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: ONE_YEAR_SECONDS,
      });
    }
    const rest = createHttpClient({ key });
    const request = await rest.auth.createTokenRequest({
      clientId: `v-${id}`,
      ttl: TOKEN_TTL_MS,
      capability: { village: ["publish", "subscribe", "presence"] },
    });
    return Response.json(request, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "token-failed" }, { status: 502 });
  }
}
