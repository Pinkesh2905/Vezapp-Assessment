import React from 'react';

/** The V from the company logo, traced from public/branding/vezapp-logo.png. Do not redraw it by hand. */
export const VEZAPP_MARK_PATHS = [
  'M4 14L80.6 14L77.4 20L17.2 20L12.7 16.1L41.9 60.8L39.8 66.8L38.8 67.3Z',
  'M38.9 67.2L40.3 67L64.3 29.8L70.4 31.5L43.2 74Z',
  'M23.6 22.1L30.8 22L43 41.1L54.8 22L76.2 22.1L72.5 28.2L58.2 28.2L43.1 52.5Z',
];

export const VezappMark: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="4 14 77 60" className={className} fill="currentColor" aria-hidden="true">
    {VEZAPP_MARK_PATHS.map((d) => (
      <path key={d} d={d} />
    ))}
  </svg>
);
