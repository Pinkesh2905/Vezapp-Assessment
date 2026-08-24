'use client';

import React from 'react';
import { BRANDING } from '@/config/branding';

interface TestHeaderProps {
  testTitle?: string;
  candidateName?: string;
  timerComponent?: React.ReactNode;
}

export const TestHeader: React.FC<TestHeaderProps> = ({
  testTitle,
  candidateName,
  timerComponent,
}) => {
  return (
    <header className="h-16 bg-white border-b border-gray-200 px-6 flex items-center justify-between sticky top-0 z-40 shadow-xs">
      <div className="flex items-center gap-4">
        {/* Vezapp Logo top-left */}
        <img
          src={BRANDING.logoPath}
          alt={BRANDING.companyName}
          className="h-8 w-auto object-contain"
        />
        {testTitle && (
          <div className="hidden sm:block border-l border-gray-200 pl-4">
            <h1 className="text-xs font-bold text-gray-900 tracking-wide uppercase">{testTitle}</h1>
            {candidateName && <p className="text-[11px] text-gray-500">Candidate: {candidateName}</p>}
          </div>
        )}
      </div>

      {timerComponent && <div>{timerComponent}</div>}
    </header>
  );
};
