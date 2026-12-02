// 랜덤 익명 닉네임 — "형용사 + 겨울·새해 낱말" (예: 포근한 눈송이). 서버가 정해서 저장한다(사용자 입력 아님).
// 낱말은 전부 직접 고른 일반 단어.

export const NICKNAME_ADJECTIVES: readonly string[] = [
  "포근한", "반짝이는", "따뜻한", "설레는", "조용한", "용감한", "다정한", "씩씩한",
  "느긋한", "부지런한", "말랑한", "환한", "수줍은", "든든한", "새하얀", "몽글몽글한",
];

export const NICKNAME_NOUNS: readonly string[] = [
  "눈송이", "등불", "새벽별", "해돋이", "털장갑", "군고구마", "붕어빵", "눈사람",
  "목도리", "호빵", "겨울잠", "새해", "떡국", "보름달", "산토끼", "고드름",
];

/** rand 는 0 이상 1 미만 — 테스트에선 고정값을 넣는다 */
export function pickNickname(rand: () => number): string {
  const adjective = NICKNAME_ADJECTIVES[Math.floor(rand() * NICKNAME_ADJECTIVES.length)] ?? NICKNAME_ADJECTIVES[0];
  const noun = NICKNAME_NOUNS[Math.floor(rand() * NICKNAME_NOUNS.length)] ?? NICKNAME_NOUNS[0];
  return `${adjective} ${noun}`;
}

/**
 * 기기(익명 쿠키)마다 늘 같은 닉네임 — 익명 판별값(HMAC hex)에서 정해진 규칙으로 뽑는다.
 * 같은 기기에서 날린 소원은 닉네임이 같아서 "내 소원"·하늘에서 한 사람으로 보인다.
 * DB·쿠키를 더 만들지 않음. 조합이 256개라 다른 사람과 겹칠 수는 있다 (닉네임은 보여 주는 이름일 뿐, 내 것 판단엔 안 씀).
 * 판별값이 이상하면(16진수 아님·짧음) 첫 조합으로.
 */
export function nicknameForClient(clientHash: string): string {
  const parts = [clientHash.slice(0, 8), clientHash.slice(8, 16)].map((hex) =>
    /^[0-9a-f]{8}$/i.test(hex) ? parseInt(hex, 16) / 2 ** 32 : 0,
  );
  let i = 0;
  return pickNickname(() => parts[i++] ?? 0);
}
