// 접속 토큰 발급 횟수 제한 — 같은 IP가 토큰을 마구 받아 실시간 연결 한도(Ably)를 채우지 못하게 한다. 순수 함수라 테스트로 고정.
// 서버리스 인스턴스마다 기억이 따로라서 "인스턴스당" 제한이다(완벽한 전체 제한은 아님) — 한 사람이 같은 곳을 계속 두드리는 경우를 막는 용도.

/** 한 IP가 이 시간 안에 받을 수 있는 토큰 수. 학교·통신사처럼 IP 하나를 여럿이 쓰는 곳이 새해 0시에 몰려도 넘지 않게 넉넉히 */
export const TOKEN_LIMIT = 60;
export const TOKEN_WINDOW_MS = 10 * 60 * 1000;
/** 기억하는 IP 수 상한 — 넘으면 오래된 것부터 버려 메모리가 무한히 늘지 않게 */
const MAX_KEYS = 5000;

export interface LimitResult {
  ok: boolean;
  /** 막혔을 때 몇 초 뒤에 다시 시도할 수 있는지 */
  retryAfterSec: number;
}

export interface RateLimiter {
  check(key: string, now: number): LimitResult;
}

export function createRateLimiter(limit: number, windowMs: number, maxKeys: number = MAX_KEYS): RateLimiter {
  // key → 최근 요청 시각들 (오래된 순)
  const hits = new Map<string, number[]>();

  return {
    check(key: string, now: number): LimitResult {
      const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
      if (recent.length >= limit) {
        hits.set(key, recent);
        const oldest = recent[0] ?? now;
        return { ok: false, retryAfterSec: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)) };
      }
      recent.push(now);
      // 다시 넣어 "가장 최근 사용" 순서로 — Map 은 넣은 순서를 기억하므로 맨 앞이 가장 오래 안 쓴 키
      hits.delete(key);
      hits.set(key, recent);
      while (hits.size > maxKeys) {
        const oldestKey = hits.keys().next().value;
        if (oldestKey === undefined) break;
        hits.delete(oldestKey);
      }
      return { ok: true, retryAfterSec: 0 };
    },
  };
}

/** 접속 IP — Vercel 은 x-forwarded-for 맨 앞에 실제 IP를 넣어 준다. 없으면 한 덩어리("unknown")로 묶임 */
export function clientIpOf(forwardedFor: string | null, realIp: string | null): string {
  const first = forwardedFor?.split(",")[0]?.trim();
  return first || realIp?.trim() || "unknown";
}
