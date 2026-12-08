// 새해 부적 — 4가지 종류 × 4장 (public/img/<종류>_<번호>.png). 순수 함수 (테스트 대상).
// 종류를 고르면 그 종류의 4장 중 랜덤 1장이 나온다. 다시 뽑을 땐 방금 나온 장을 빼고 뽑는다.

export type CharmKind = "health" | "love" | "job" | "wealth";

export interface CharmKindInfo {
  id: CharmKind;
  /** 화면에 보이는 이름 = 이미지 파일 이름 앞부분 */
  label: string;
  icon: string;
}

export const CHARM_KINDS: readonly CharmKindInfo[] = [
  { id: "health", label: "건강", icon: "🌿" },
  { id: "love", label: "연애", icon: "💗" },
  { id: "job", label: "취업", icon: "💼" },
  { id: "wealth", label: "재물", icon: "💰" },
];

/** 한 종류의 부적 장 수 */
export const CHARMS_PER_KIND = 4;

export interface Charm {
  kind: CharmKind;
  /** 1 ~ CHARMS_PER_KIND */
  number: number;
}

export function kindInfo(kind: CharmKind): CharmKindInfo {
  const info = CHARM_KINDS.find((k) => k.id === kind);
  if (!info) throw new Error(`알 수 없는 부적 종류: ${kind}`);
  return info;
}

/** 화면용 가벼운 이미지 주소 (public/charms, 장당 약 30KB — scripts/make-charm-thumbs.mjs 로 만든 webp) */
export function charmImageSrc(charm: Charm): string {
  return `/charms/${charm.kind}_${charm.number}.webp`;
}

/** 모든 부적 화면용 이미지 주소 (미리 받아 두기용) */
export function allCharmImageSrcs(): string[] {
  return CHARM_KINDS.flatMap((k) => Array.from({ length: CHARMS_PER_KIND }, (_, i) => charmImageSrc({ kind: k.id, number: i + 1 })));
}

/** 그 종류에서 1장 뽑기. exclude 가 있으면 그 번호는 빼고 (다시 뽑기). rand: 0 이상 1 미만 */
export function pickCharm(kind: CharmKind, rand: () => number, exclude?: number): Charm {
  const numbers: number[] = [];
  for (let n = 1; n <= CHARMS_PER_KIND; n++) if (n !== exclude) numbers.push(n);
  const index = Math.min(numbers.length - 1, Math.floor(rand() * numbers.length));
  return { kind, number: numbers[index] ?? 1 };
}
