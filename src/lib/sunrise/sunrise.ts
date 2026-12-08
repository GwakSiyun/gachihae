// 새해 해맞이 — 시각 → 하늘 진행도(0 = 밤, 0.5 = 새벽빛, 1 = 낮). 화면과 상관없는 순수 계산이라 테스트로 고정한다.

/** 새해 0시 (한국 시간) — 카운트다운도 같은 값을 쓴다 */
export const NEW_YEAR_MS: number = Date.parse("2027-01-01T00:00:00+09:00");
/** 새해 첫날이 끝나는 때 — 이때 밤으로 돌아간다 */
export const NEW_YEAR_DAY_END_MS: number = Date.parse("2027-01-02T00:00:00+09:00");
/** 해가 떠오르는 데 걸리는 시간 (밤 → 낮) */
export const SUNRISE_DURATION_MS = 60_000;
/** 첫날이 끝나기 전 다시 어두워지는 시간 */
export const SUNSET_DURATION_MS = 60_000;

export type SunrisePreview = "sunrise" | "day";

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * 하늘 진행도. 평소 0(밤) → 새해 0시부터 60초 동안 0→1 → 새해 첫날 내내 1(낮) → 첫날이 끝나기 1분 전부터 서서히 0.
 * preview(주소 ?preview=)가 있으면 실제 날짜와 상관없이: "sunrise" = previewStartMs부터 해 뜨는 연출, "day" = 낮 고정.
 */
export function sunriseProgress(
  now: number,
  preview: SunrisePreview | null,
  previewStartMs: number,
): number {
  if (preview === "day") return 1;
  if (preview === "sunrise") return clamp01((now - previewStartMs) / SUNRISE_DURATION_MS);
  if (now < NEW_YEAR_MS || now >= NEW_YEAR_DAY_END_MS) return 0;
  const rise = clamp01((now - NEW_YEAR_MS) / SUNRISE_DURATION_MS);
  const fall = clamp01((NEW_YEAR_DAY_END_MS - now) / SUNSET_DURATION_MS);
  return Math.min(rise, fall);
}

/** 주소의 ?preview= 값 읽기 — 모르는 값이면 null */
export function parsePreview(search: string): SunrisePreview | null {
  const value = new URLSearchParams(search).get("preview");
  return value === "sunrise" || value === "day" ? value : null;
}

export interface Keyframe {
  /** 0 = 밤→새벽, 1 = 새벽→낮 */
  segment: 0 | 1;
  /** 그 구간 안에서 0~1 */
  t: number;
}

/** 진행도를 (밤, 새벽, 낮) 3개 키프레임 사이 위치로 바꾼다 */
export function keyframeAt(progress: number): Keyframe {
  const p = clamp01(progress);
  if (p < 0.5) return { segment: 0, t: p * 2 };
  return { segment: 1, t: (p - 0.5) * 2 };
}

/** 해 높이(라디안) — 0.1~0.9 구간에서 부드럽게 올라옴. 지평선 아래에서 시작해 능선 위로 */
export function sunElevation(progress: number): number {
  const from = -0.12;
  const to = 0.38;
  return from + (to - from) * smoothstep(0.1, 0.9, progress);
}

let cachedPreview: SunrisePreview | null | undefined;
let cachedPreviewStart: number | null = null;

/** 지금 시각의 하늘 진행도 — 장면 안 여러 곳(하늘·소원등)이 같은 값을 쓰도록 한곳에서 계산. 브라우저에서만 호출 */
export function currentSunrise(now: number): number {
  if (cachedPreview === undefined) cachedPreview = parsePreview(window.location.search);
  if (cachedPreviewStart === null) cachedPreviewStart = now;
  return sunriseProgress(now, cachedPreview, cachedPreviewStart);
}

/** 소원등이 날아오르는 높이(m) */
export const LANTERN_RELEASE_RISE = 90;

export interface LanternRelease {
  /** 올라간 높이(m) */
  rise: number;
  /** 크기 배율 (멀어지며 작아져 사라짐, 0 = 사라짐) */
  scale: number;
}

/**
 * 해가 뜰 때 옛 소원등이 하늘로 날아가는 모습. 등불마다 출발 시각이 조금씩 달라 한꺼번에 뜨지 않고 차례로 올라간다.
 * phase 는 등불마다 정해진 0~2π 값 — 늘 같은 순서.
 */
export function lanternRelease(progress: number, phase: number): LanternRelease {
  const unit = (((phase / (Math.PI * 2)) % 1) + 1) % 1;
  const start = 0.1 + unit * 0.55;
  const t = smoothstep(start, start + 0.25, progress);
  return { rise: t * LANTERN_RELEASE_RISE, scale: 1 - smoothstep(0.75, 1, t) };
}
