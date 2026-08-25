'use client';

import React from 'react';
import { BRANDING } from '@/config/branding';
import { ShieldCheck, Maximize2 } from 'lucide-react';

interface TestHeaderProps {
  testTitle?: string;
  candidateName?: string;
  timerComponent?: React.ReactNode;
  onRequestFullscreen?: () => void;
  isFullscreen?: boolean;
}

export const TestHeader: React.FC<TestHeaderProps> = ({
  testTitle,
  candidateName,
  timerComponent,
  onRequestFullscreen,
  isFullscreen = true,
}) => {
  return (
    <header className="h-16 bg-white/95 backdrop-blur-md border-b border-gray-100 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-40 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
      <div className="flex items-center gap-4">
        {/* Vezapp Logo top-left */}
        <img
          src={BRANDING.logoPath}
          alt={BRANDING.companyName}
          className="h-8 w-auto object-contain"
        />
        {testTitle && (
          <div className="hidden md:block border-l border-gray-200/80 pl-4">
            <h1 className="text-xs font-bold text-gray-900 tracking-wide uppercase">{testTitle}</h1>
            {candidateName && <p className="text-[11px] text-gray-400 font-medium">Candidate: {candidateName}</p>}
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        {/* Fullscreen Proctored Status Indicator */}
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EDFAF8] border border-teal-100 text-[#089C9A] text-[11px] font-bold">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Full-Screen Secure</span>
        </div>

        {!isFullscreen && onRequestFullscreen && (
          <button
            onClick={onRequestFullscreen}
            className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold hover:bg-amber-100 cursor-pointer transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Enable Full Screen</span>
          </button>
        )}

        {timerComponent && <div>{timerComponent}</div>}
      </div>
    </header>
  );
};
