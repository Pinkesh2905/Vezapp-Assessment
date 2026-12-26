import React from 'react';
import { Check } from 'lucide-react';
import { VezappMark } from '@/components/brand/VezappMark';
import { WelcomeShell } from '@/components/brand/WelcomeShell';

const PIECES = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2;
  const far = 130 + (i % 4) * 55;
  return { '--x': `${Math.round(Math.cos(angle) * far)}px`, '--y': `${Math.round(Math.sin(angle) * far * 0.8)}px`, '--r': `${(i % 5) * 70 - 140}deg` } as React.CSSProperties;
});

export default function SubmittedPage() {
  return (
    <WelcomeShell>
      <div className="panel relative mx-auto w-full max-w-[600px] px-6 py-12 text-center !shadow-raised sm:px-12 sm:py-16">
        <div className="pointer-events-none absolute left-1/2 top-24" aria-hidden="true">
          {PIECES.map((style, i) => (
            <span key={i} className="burst absolute opacity-0" style={style}><VezappMark className={i % 3 ? 'w-6 text-logo' : 'w-9 text-brand'} /></span>
          ))}
        </div>
        <span className="pop-in mx-auto flex h-20 w-20 items-center justify-center rounded-xl bg-brand-tint text-brand"><Check className="h-10 w-10" strokeWidth={3} aria-hidden="true" /></span>
        <h1 className="mt-7 text-[38px] font-extrabold leading-[1.06] tracking-[-0.04em] text-gray-950 sm:text-[52px]">Done. <span className="text-bar">Good work!</span></h1>
        <p className="mx-auto mt-4 max-w-md text-[17px] leading-relaxed text-gray-600">Your test is submitted and all your answers are saved. Your interviewer will contact you about the next step.</p>
        <p className="mt-3 text-[15px] text-gray-500">You can close this page now.</p>
      </div>
    </WelcomeShell>
  );
}
