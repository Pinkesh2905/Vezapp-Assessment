'use client';

import React, { useState, useEffect, useRef } from 'react';
import { clsx } from 'clsx';

interface TimerProps {
  /** Seconds left according to the server, so a wrong clock on the candidate's computer does not matter */
  remainingSeconds: number;
  onTimeExpired: () => void;
}

export const Timer: React.FC<TimerProps> = ({ remainingSeconds, onTimeExpired }) => {
  const [deadline] = useState(() => Date.now() + remainingSeconds * 1000);
  const [secondsLeft, setSecondsLeft] = useState(remainingSeconds);
  const expireRef = useRef(onTimeExpired);

  useEffect(() => {
    expireRef.current = onTimeExpired;
  });

  useEffect(() => {
    const interval = setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left <= 0) {
        clearInterval(interval);
        expireRef.current();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [deadline]);

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const low = secondsLeft <= 300;

  return (
    <p
      role="timer"
      aria-label={`Time left ${minutes} minutes`}
      className={clsx('flex items-baseline gap-2 rounded-md px-2.5 py-1 text-lg font-bold', secondsLeft <= 60 ? 'bg-wrong text-white' : low ? 'bg-half-tint text-half' : 'text-gray-950')}
    >
      <span className="text-sm font-medium max-sm:hidden">{secondsLeft <= 60 ? 'Last minute' : 'Time left'}</span>
      {formattedTime}
    </p>
  );
};
