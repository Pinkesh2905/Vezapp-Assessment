import React from 'react';
import { BRANDING } from '@/config/branding';

export const Logo: React.FC<{ className?: string }> = ({ className = 'h-9' }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={BRANDING.logoPath} alt="Vezapp" width={329} height={90} className={`${className} w-auto shrink-0`} />
);
