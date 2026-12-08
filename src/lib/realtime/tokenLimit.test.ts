import { describe, expect, it } from "vitest";
import { clientIpOf, createRateLimiter } from "./tokenLimit";

describe("createRateLimiter", () => {
  it("한도까지는 통과하고 그 다음부터 막는다", () => {
    const limiter = createRateLimiter(3, 1000);
    expect(limiter.check("a", 0).ok).toBe(true);
    expect(limiter.check("a", 10).ok).toBe(true);
    expect(limiter.check("a", 20).ok).toBe(true);
    expect(limiter.check("a", 30).ok).toBe(false);
  });

  it("IP마다 따로 센다", () => {
    const limiter = createRateLimiter(1, 1000);
    expect(limiter.check("a", 0).ok).toBe(true);
    expect(limiter.check("b", 0).ok).toBe(true);
    expect(limiter.check("a", 1).ok).toBe(false);
  });

  it("시간이 지나면 다시 받을 수 있고, 막힌 동안은 기다릴 초를 알려 준다", () => {
    const limiter = createRateLimiter(1, 10_000);
    limiter.check("a", 0);
    const blocked = limiter.check("a", 4_000);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSec).toBe(6);
    expect(limiter.check("a", 10_000).ok).toBe(true);
  });

  it("막힌 요청은 횟수를 늘리지 않는다(계속 두드려도 풀리는 시각이 안 밀림)", () => {
    const limiter = createRateLimiter(1, 10_000);
    limiter.check("a", 0);
    for (let t = 1000; t < 9000; t += 1000) limiter.check("a", t);
    expect(limiter.check("a", 10_000).ok).toBe(true);
  });

  it("기억하는 IP 수에 상한이 있어 오래된 것부터 잊는다", () => {
    const limiter = createRateLimiter(1, 10_000, 2);
    limiter.check("a", 0);
    limiter.check("b", 1);
    limiter.check("c", 2);
    // a 는 밀려나 새로 센다
    expect(limiter.check("a", 3).ok).toBe(true);
    expect(limiter.check("c", 4).ok).toBe(false);
  });
});

describe("clientIpOf", () => {
  it("x-forwarded-for 맨 앞 → x-real-ip → unknown 순서", () => {
    expect(clientIpOf("1.1.1.1, 2.2.2.2", "3.3.3.3")).toBe("1.1.1.1");
    expect(clientIpOf(null, "3.3.3.3")).toBe("3.3.3.3");
    expect(clientIpOf(null, null)).toBe("unknown");
    expect(clientIpOf("", " ")).toBe("unknown");
  });
});
