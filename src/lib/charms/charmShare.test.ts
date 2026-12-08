import { describe, expect, it, vi } from "vitest";
import { charmFileName, charmOriginalSrc, shareCharm, type ShareEnv } from "./charmShare";

const charm = { kind: "love", number: 2 } as const;
const file = new File(["x"], "a.png", { type: "image/png" });

describe("부적 저장·공유", () => {
  it("원본 주소·파일 이름", () => {
    expect(charmOriginalSrc(charm)).toBe(`/img/${encodeURIComponent("연애")}_2.png`);
    expect(charmFileName(charm)).toBe("같이해맞이-연애-부적.png");
  });

  it("파일 공유가 되면 이미지째 공유", async () => {
    const share = vi.fn<NonNullable<ShareEnv["share"]>>().mockResolvedValue();
    const r = await shareCharm(charm, file, { share, canShare: () => true });
    expect(r).toBe("shared");
    expect(share.mock.calls[0]?.[0].files).toEqual([file]);
  });

  it("파일 공유가 안 되면 글+주소로 공유", async () => {
    const share = vi.fn<NonNullable<ShareEnv["share"]>>().mockResolvedValue();
    const r = await shareCharm(charm, file, { share, canShare: () => false });
    expect(r).toBe("shared");
    expect(share.mock.calls[0]?.[0].files).toBeUndefined();
    expect(share.mock.calls[0]?.[0].url).toContain("https://");
  });

  it("공유 기능이 없으면 주소 복사, 복사도 없으면 실패", async () => {
    const writeText = vi.fn<NonNullable<ShareEnv["writeText"]>>().mockResolvedValue();
    expect(await shareCharm(charm, file, { writeText })).toBe("copied");
    expect(await shareCharm(charm, file, {})).toBe("failed");
  });

  it("공유창을 닫으면 cancelled, 다른 오류는 failed", async () => {
    const abort = (): Promise<void> => Promise.reject(new DOMException("x", "AbortError"));
    expect(await shareCharm(charm, null, { share: abort })).toBe("cancelled");
    expect(await shareCharm(charm, null, { share: () => Promise.reject(new Error("x")) })).toBe("failed");
  });
});
