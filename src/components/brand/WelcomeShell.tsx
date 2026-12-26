import React from 'react';
import Link from 'next/link';
import { BigV } from './BigV';
import { Logo } from './Logo';

/** Pages people see before and after the test: light page, large V on the right, floating bar at the top. */
export const WelcomeShell: React.FC<{ children: React.ReactNode; action?: React.ReactNode; footer?: React.ReactNode; markSide?: 'left' | 'right' }> = ({ children, action, footer, markSide = 'right' }) => (
  <div className="relative isolate flex min-h-dvh flex-col overflow-hidden">
    <div className="pointer-events-none absolute inset-0 -z-10 text-logo" aria-hidden="true">
      <BigV className={`absolute max-lg:hidden ${markSide === 'left' ? 'lg:left-[3vw] lg:top-[24vh] lg:w-[min(36vw,58vh,520px)] lg:opacity-[0.16]' : 'lg:right-[2vw] lg:top-[150px] lg:w-[min(24vw,400px)] lg:opacity-[0.28]'}`} />
    </div>

    <header className="px-3 pt-[max(12px,env(safe-area-inset-top))] sm:px-6 sm:pt-5">
      <div className="panel mx-auto flex max-w-[1180px] items-center justify-between gap-3 py-3 pl-5 pr-3 sm:py-4 sm:pl-7 sm:pr-5">
        <Link href="/" aria-label="Vezapp Assessment" className="flex min-h-11 items-center"><Logo className="h-8 sm:h-10" /></Link>
        {action}
      </div>
    </header>

    <main className="enter mx-auto flex w-full max-w-[1100px] flex-1 flex-col justify-center px-4 py-10 sm:px-6 lg:py-12">{children}</main>
    {footer}
  </div>
);
