// 부적 저장·공유 — 순수 함수 (테스트 대상). 저장·공유는 화질 좋은 원본 PNG(public/img)를 쓴다.
import { SITE_NAME, SITE_URL } from "../site";
import { kindInfo, type Charm } from "./charms";

/** 원본 이미지 주소 (한글 파일 이름이라 인코딩) */
export function charmOriginalSrc(charm: Charm): string {
  return `/img/${encodeURIComponent(kindInfo(charm.kind).label)}_${charm.number}.png`;
}

/** 저장될 파일 이름 */
export function charmFileName(charm: Charm): string {
  return `${SITE_NAME}-${kindInfo(charm.kind).label}-부적.png`;
}

/** 공유할 때 같이 보낼 글 */
export function charmShareText(charm: Charm): string {
  return `${kindInfo(charm.kind).label} 부적을 받았어요 🧧 새해 같이 해맞이해요!`;
}

/** 공유 결과 — shared: 공유창으로 보냄 · copied: 링크 복사 · cancelled: 사용자가 닫음 · failed: 안 됨 */
export type ShareResult = "shared" | "copied" | "cancelled" | "failed";

/** 브라우저 공유 기능 중 쓰는 부분만 (테스트에서 가짜로 바꿔 끼우기 위해) */
export interface ShareEnv {
  share?: (data: ShareData) => Promise<void>;
  canShare?: (data: ShareData) => boolean;
  writeText?: (text: string) => Promise<void>;
}

/**
 * 공유 순서: ① 이미지 파일째 공유창 ② 안 되면 글+주소 공유창 ③ 그것도 없으면(PC) 주소 복사.
 * 사용자가 공유창을 닫으면(AbortError) cancelled.
 */
export async function shareCharm(charm: Charm, file: File | null, env: ShareEnv): Promise<ShareResult> {
  const text = charmShareText(charm);
  try {
    if (env.share && file) {
      const withFile: ShareData = { files: [file], text, title: SITE_NAME };
      if (env.canShare?.(withFile)) {
        await env.share(withFile);
        return "shared";
      }
    }
    if (env.share) {
      await env.share({ text, title: SITE_NAME, url: SITE_URL });
      return "shared";
    }
    if (env.writeText) {
      await env.writeText(SITE_URL);
      return "copied";
    }
    return "failed";
  } catch (e) {
    return e instanceof DOMException && e.name === "AbortError" ? "cancelled" : "failed";
  }
}

/** 저장 결과 — shared: 공유창(사진 앱에 저장 포함) · downloaded: 파일로 내려받음 · cancelled: 공유창 닫음 */
export type SaveResult = "shared" | "downloaded" | "cancelled";

export interface SaveEnv extends Pick<ShareEnv, "share" | "canShare"> {
  /** 폰·태블릿(터치 기기)인지 — 폰에서 파일로 내려받으면 사진첩이 아니라 '파일' 미리보기만 떠서, 공유창(이미지 저장)을 먼저 씀 */
  preferShare: boolean;
  download: (file: File) => void;
}

/**
 * 저장: 터치 기기이고 파일 공유가 되면 공유창을 연다 (거기서 "이미지 저장"으로 사진첩에 저장).
 * 공유창이 안 되거나 오류면 파일 내려받기로. 사용자가 공유창을 닫으면 cancelled (다시 내려받지 않음).
 */
export async function saveCharm(file: File, env: SaveEnv): Promise<SaveResult> {
  if (env.preferShare && env.share && env.canShare?.({ files: [file] })) {
    try {
      await env.share({ files: [file] });
      return "shared";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
    }
  }
  env.download(file);
  return "downloaded";
}
