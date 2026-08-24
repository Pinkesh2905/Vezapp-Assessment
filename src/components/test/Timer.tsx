'use client';

import React, { useState, useEffect } from 'react';
import { Clock, AlertTriangle } from 'lucide-react';

interface TimerProps {
  timeLimitMinutes: number;
  startedAt?: string | null;
  onTimeExpired: () => void;
}

export const Timer: React.FC<TimerProps> = ({
  timeLimitMinutes,
  startedAt,
  onTimeExpired,
}) => {
  const calculateRemaining = () => {
    if (!startedAt) return timeLimitMinutes * 60;
    const startMs = new Date(startedAt).getTime();
    const nowMs = Date.now();
    const elapsedSeconds = Math.floor((nowMs - startMs) / 1000);
    const totalSeconds = timeLimitMinutes * 60;
    const remaining = totalSeconds - elapsedSeconds;
    return remaining > 0 ? remaining : 0;
  };

  const [secondsLeft, setSecondsLeft] = useState<number>(calculateRemaining);

  useEffect(() => {
    const interval = setInterval(() => {
      const remaining = calculateRemaining();
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        clearInterval(interval);
        onTimeExpired();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [startedAt, timeLimitMinutes]);

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const is5MinWarning = secondsLeft <= 300 && secondsLeft > 60;
  const is1MinWarning = secondsLeft <= 60 && secondsLeft > 0;

  return (
    <div className="flex items-center gap-2">
      {is1MinWarning && (
        <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200 animate-pulse">
          <AlertTriangle className="w-3 h-3" /> Final minute!
        </span>
      )}
      {is5MinWarning && (
        <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
          <AlertTriangle className="w-3 h-3" /> 5 mins left
        </span>
      )}

      <div
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono text-xs font-bold transition-colors ${
          is1MinWarning
            ? 'bg-rose-600 text-white animate-pulse'
            : is5MinWarning
            ? 'bg-amber-100 text-amber-900 border border-amber-300'
            : 'bg-gray-100 text-gray-800 border border-gray-200'
        }`}
      >
        <Clock className="w-3.5 h-3.5" />
        <span>{formattedTime}</span>
      </div>
    </div>
  );
};
