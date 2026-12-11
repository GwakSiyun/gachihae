'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { NICKNAME_MAX, NICKNAME_MIN } from '@/lib/player/profile';
import { NICKNAME_REJECT_MESSAGES, checkNickname } from '@/lib/wishes/moderation';
import { pickNickname } from '@/lib/wishes/nickname';
import Lantern from './scene/Lantern';

interface OnboardingProps {
  onComplete: (data: { nickname: string; gender: 'male' | 'female' }) => void;
}

/** 화면에 맞는 카드 배율 — 기준 카드(460×800)가 화면 안에 들어가게, 작은 화면은 0.7 배까지 줄이고 큰 화면도 1.1 배까지만 */
function fitScale(): number {
  const s = Math.min(window.innerWidth / 460, window.innerHeight / 800);
  return Math.round(Math.min(1.1, Math.max(0.7, s)) * 100) / 100;
}

function onResize(cb: () => void): () => void {
  window.addEventListener('resize', cb);
  return (): void => window.removeEventListener('resize', cb);
}

/** 닉네임 칸 아래로 남길 여백(px) — 안내 문구와 아이폰 키보드 위 도구 막대까지 */
const KEYBOARD_GAP = 90;
/** 보이는 화면이 이만큼(px) 넘게 줄면 키보드가 올라온 것으로 봄 */
const KEYBOARD_MIN = 120;

/**
 * 폰 키보드가 닉네임 칸을 가리면 카드를 그만큼 위로 올린다.
 * 아이폰은 키보드가 올라와도 페이지 크기를 줄이지 않고 위에 덮어서, 보이는 영역(visualViewport)을 직접 재야 한다.
 */
function useKeyboardLift(
  screen: React.RefObject<HTMLDivElement | null>,
  card: React.RefObject<HTMLDivElement | null>,
  input: React.RefObject<HTMLInputElement | null>,
): number {
  const [lift, setLift] = useState<number>(0);
  useEffect((): (() => void) | undefined => {
    const view = window.visualViewport;
    const field = input.current;
    if (!view || !field) return undefined;
    const update = (): void => {
      const outer = screen.current;
      const moving = card.current;
      if (!outer || !moving || document.activeElement !== field || window.innerHeight - view.height < KEYBOARD_MIN) {
        setLift(0);
        return;
      }
      // 올리기 전 자리 기준으로 계산 (이미 올린 만큼은 빠지도록 — 카드 안에서의 거리만 잼)
      const inside = field.getBoundingClientRect().bottom - moving.getBoundingClientRect().top;
      const bottom = outer.getBoundingClientRect().top + moving.offsetTop + inside;
      setLift(Math.max(0, Math.round(bottom + KEYBOARD_GAP - (view.offsetTop + view.height))));
    };
    view.addEventListener('resize', update);
    view.addEventListener('scroll', update);
    field.addEventListener('focus', update);
    field.addEventListener('blur', update);
    return (): void => {
      view.removeEventListener('resize', update);
      view.removeEventListener('scroll', update);
      field.removeEventListener('focus', update);
      field.removeEventListener('blur', update);
    };
  }, [screen, card, input]);
  return lift;
}

export default function Onboarding({
  onComplete,
}: OnboardingProps): React.ReactNode {
  const [gender, setGender] = useState<'male' | 'female'>('male');
  // 온보딩은 브라우저에서만 그려져서(저장값 확인 후) 처음부터 랜덤 닉네임
  const [nickname, setNickname] = useState<string>(() =>
    pickNickname(Math.random),
  );
  const scale = useSyncExternalStore(onResize, fitScale, (): number => 1);
  const inputRef = useRef<HTMLInputElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const liftRef = useRef<HTMLDivElement>(null);
  const lift = useKeyboardLift(screenRef, liftRef, inputRef);
  const length = nickname.trim().length;
  // 2~10자 + 개인정보·금지어 검사 — 소원 서버와 같은 규칙 (다른 사람 화면에도 이 이름이 보임)
  const check = checkNickname(nickname);
  const valid = check.ok;
  const rejectNote = !check.ok && check.reason !== 'length' ? NICKNAME_REJECT_MESSAGES[check.reason] : null;

  const handleRandomize = (): void => {
    setNickname(pickNickname(Math.random));
  };

  const handleStart = (): void => {
    if (!valid) return;
    onComplete({ nickname: check.nickname, gender });
  };

  return (
    <div ref={screenRef} className="sky-fallback absolute inset-0 z-40 flex items-center justify-center px-6">
      {/* 키보드가 올라오면 카드를 위로 */}
      <div
        ref={liftRef}
        className="flex w-full justify-center transition-transform duration-200"
        style={{ transform: `translateY(-${lift}px)` }}
      >
      {/* 화면 크기에 맞춰 카드 전체를 늘리고 줄임 (기준 카드 460×800, 0.7~1.1배) */}
      <div
        className="w-full max-w-sm rounded-3xl bg-white/10 px-8 pt-8 pb-2 backdrop-blur-md shadow-xl border border-white/20"
        style={{ transform: `scale(${scale})` }}
      >
        <div className="flex justify-center mb-2">
          <Lantern className="w-16 h-20" />
        </div>
        <h2 className="mb-2 text-2xl font-bold text-center">같이 해맞이</h2>

        <h4 className="mb-8 text-sm text-center">
          마을에서 사용할 모습을 정해주세요
        </h4>

        {/* 성별 선택 */}
        <div className="mb-8">
          <label className="mb-3 block text-sm font-medium text-sub/90">
            캐릭터를 골라주세요
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setGender('male')}
              className={`rounded-2xl py-4 transition-all ${
                gender === 'male'
                  ? 'bg-white text-night shadow-lg'
                  : 'bg-white/5 hover:bg-white/10 text-white'
              }`}
            >
              <span className="text-sm font-semibold">남자</span>
            </button>
            <button
              onClick={() => setGender('female')}
              className={`rounded-2xl py-4 transition-all ${
                gender === 'female'
                  ? 'bg-white text-night shadow-lg'
                  : 'bg-white/5 hover:bg-white/10 text-white'
              }`}
            >
              <span className="text-sm font-semibold">여자</span>
            </button>
          </div>
        </div>

        {/* 닉네임 설정 */}
        <div className="mb-4">
          <label className="mb-3 block text-sm font-medium text-sub/90">
            마을에서 사용할 닉네임
          </label>
          <div className="flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              aria-invalid={!valid}
              aria-describedby="nickname-rule"
              className="min-w-0 flex-1 rounded-2xl bg-white/10 px-5 py-4 text-lg font-medium outline-none focus:ring-2 focus:ring-white/30"
              maxLength={NICKNAME_MAX}
            />
            {/* 수정: 입력 칸으로 바로 가서 글자 전체 선택 (예전엔 눌러도 아무 일 없던 버튼) */}
            <button
              type="button"
              onClick={(): void => {
                inputRef.current?.focus();
                inputRef.current?.select();
              }}
              className="shrink-0 whitespace-nowrap rounded-2xl bg-white/10 px-4 py-4 text-sm font-semibold hover:bg-white/20 transition-colors"
            >
              수정
            </button>
          </div>
          {/* 2~10자 안내 — 맞지 않으면 빨갛게, [마을로 들어가기]도 못 누름 */}
          <p
            id="nickname-rule"
            className={`mt-3 text-sm transition-colors ${valid ? 'text-sub' : 'font-semibold text-[#ff8a7a]'}`}
          >
            {rejectNote ?? `닉네임은 ${NICKNAME_MIN}~${NICKNAME_MAX}자로 정해 주세요 (${length}/${NICKNAME_MAX})`}
          </p>
          <button
            type="button"
            onClick={handleRandomize}
            className="mt-3 w-full rounded-2xl border border-white/20 py-4 text-m font-semibold hover:bg-white/5 transition-colors"
          >
            다른 이름 뽑기
          </button>

          {/* 마을로 들어가기 */}
          <button
            type="button"
            onClick={handleStart}
            disabled={!valid}
            className="w-full mt-4 rounded-2xl bg-gradient-to-r from-[#ffb25e] to-[#ff8a3d] py-4 text-lg font-bold text-white shadow-lg shadow-orange-900/20 active:scale-95 transition-transform disabled:opacity-40 disabled:active:scale-100"
          >
            마을로 들어가기
          </button>

          <h2 className="mt-3 pb-3 text-center text-sm font-medium text-white/90">
            한복 색은 무작위예요
          </h2>
        </div>
      </div>
      </div>
    </div>
  );
}
