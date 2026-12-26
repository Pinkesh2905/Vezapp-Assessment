'use client';

import React, { useEffect, useRef } from 'react';
import { VEZAPP_MARK_PATHS } from './VezappMark';

/** The logo V in three pieces: they slide together when the page opens, then follow the mouse a little. */
export const BigV: React.FC<{ className?: string }> = ({ className = '' }) => {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
    const move = (e: PointerEvent) => {
      ref.current?.style.setProperty('--mx', String(e.clientX / window.innerWidth - 0.5));
      ref.current?.style.setProperty('--my', String(e.clientY / window.innerHeight - 0.5));
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);

  return (
    <svg ref={ref} viewBox="4 14 77 60" className={`big-v overflow-visible ${className}`} fill="currentColor" aria-hidden="true">
      {VEZAPP_MARK_PATHS.map((d) => (
        <g key={d}>
          <path d={d} />
        </g>
      ))}
    </svg>
  );
};
