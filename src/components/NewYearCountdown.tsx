'use client';

import { useEffect, useState } from 'react';
import { NEW_YEAR_DAY_END_MS, NEW_YEAR_MS } from '@/lib/sunrise/sunrise';

export default function NewYearCountdown(): React.ReactNode {
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    isLessThan3Days: boolean;
    isPassed: boolean;
  } | null>(null);

  useEffect(() => {
    const calculateTime = () => {
      const now = new Date();
      // 새해 첫날이 지나면 카운트다운 자체를 숨긴다
      if (now.getTime() >= NEW_YEAR_DAY_END_MS) {
        setTimeLeft(null);
        return;
      }
      const diff = NEW_YEAR_MS - now.getTime();

      if (diff <= 0) {
        setTimeLeft({
          days: 0,
          hours: 0,
          minutes: 0,
          seconds: 0,
          isLessThan3Days: true,
          isPassed: true,
        });
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);

      const isLessThan3Days = days < 3;

      setTimeLeft({
        days,
        hours,
        minutes,
        seconds,
        isLessThan3Days,
        isPassed: false,
      });
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!timeLeft) return null;

  return (
    <div className="pointer-events-auto absolute left-1/2 top-4 -translate-x-1/2 select-none">
      <div className="flex flex-col items-center rounded-4xl bg-black/30 px-7 py-1.5 backdrop-blur-md border border-white/10 text-white shadow-lg">
        <span className="text-[11px] font-medium tracking-tight text-white/65 drop-shadow">
          2027 새해 카운트다운
        </span>
        <div className="mt-0.5">
          {timeLeft.isPassed ? (
            <span className="text-sm font-bold text-emerald-400 drop-shadow">
              새해 복 많이 받으세요! 🎉
            </span>
          ) : timeLeft.isLessThan3Days ? (
            <div className="flex items-center gap-1 font-mono text-sm font-bold text-amber-200 drop-shadow">
              <span className="bg-white/10 px-1.5 py-0.5 rounded">
                {String(timeLeft.days).padStart(2, '0')}일
              </span>
              <span>{String(timeLeft.hours).padStart(2, '0')}:</span>
              <span>{String(timeLeft.minutes).padStart(2, '0')}:</span>
              <span>{String(timeLeft.seconds).padStart(2, '0')}</span>
            </div>
          ) : (
            <span className="text-base font-extrabold tracking-tight text-white drop-shadow">
              D-{timeLeft.days}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
