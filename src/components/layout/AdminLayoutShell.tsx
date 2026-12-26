'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { clsx } from 'clsx';
import { BarChart3, CircleHelp, ClipboardCheck, FileText, House, KeyRound, LogOut, Menu, Users, X } from 'lucide-react';
import { BigV } from '@/components/brand/BigV';
import { Logo } from '@/components/brand/Logo';

const NAV = [
  { label: 'Home', href: '/admin', icon: House },
  { label: 'Candidates', href: '/admin/candidates', icon: Users },
  { label: 'Results', href: '/admin/results', icon: BarChart3 },
  { label: 'Grading', href: '/admin/grading', icon: ClipboardCheck },
  { label: 'Tests', href: '/admin/tests', icon: FileText },
  { label: 'Questions', href: '/admin/questions', icon: CircleHelp },
];

async function logout() {
  try {
    await fetch('/api/auth/logout', { method: 'POST' });
  } finally {
    window.location.href = '/admin/login';
  }
}

const NavLinks: React.FC<{ onPick?: () => void }> = ({ onPick }) => {
  const pathname = usePathname();
  // A candidate's report belongs to Results in the menu, because that is where it is opened from
  const current = /^\/admin\/candidates\/.+/.test(pathname) ? '/admin/results' : pathname;
  return (
    <>
      <nav aria-label="Main" className="space-y-1 px-3">
        {NAV.map((item) => {
          const active = item.href === '/admin' ? current === '/admin' : current.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onPick}
              aria-current={active ? 'page' : undefined}
              className={clsx(
                'group flex min-h-12 items-center gap-3 rounded-lg px-2.5 text-[15px] transition-colors duration-150',
                active ? 'bg-brand-tint font-bold text-gray-950' : 'font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-950 active:bg-gray-200'
              )}
            >
              <span className={clsx('flex h-8 w-8 items-center justify-center rounded-[10px] transition-transform duration-150 group-hover:scale-110', active ? 'bg-white text-brand' : 'text-gray-500')}>
                <item.icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>
      <Link
        href="/admin/password"
        onClick={onPick}
        aria-current={pathname === '/admin/password' ? 'page' : undefined}
        className={clsx(
          'mx-3 mt-auto flex min-h-12 shrink-0 items-center gap-3 rounded-lg px-2.5 text-[15px]',
          pathname === '/admin/password' ? 'bg-brand-tint font-bold text-gray-950' : 'font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-950 active:bg-gray-200'
        )}
      >
        <span className="flex h-8 w-8 items-center justify-center"><KeyRound className="h-[18px] w-[18px]" aria-hidden="true" /></span> Change password
      </Link>
      <button type="button" onClick={logout} className="mx-3 mb-3 flex shrink-0 min-h-12 items-center gap-3 rounded-lg px-2.5 text-left text-[15px] font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-950 active:bg-gray-200">
        <span className="flex h-8 w-8 items-center justify-center"><LogOut className="h-[18px] w-[18px]" aria-hidden="true" /></span> Log out
      </button>
    </>
  );
};

export const AdminLayoutShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  if (pathname === '/admin/login') return <>{children}</>;

  return (
    <div className="lg:grid lg:grid-cols-[232px_minmax(0,1fr)] print:block">
      <aside className="no-print sticky top-0 isolate flex h-dvh flex-col overflow-y-auto border-r border-gray-100 bg-white/85 max-lg:hidden">
        <Link href="/admin" className="px-6 pb-7 pt-6" aria-label="Home"><Logo className="h-10" /></Link>
        <NavLinks />
        {/* Only where the menu leaves room for the whole mark; the home page shows its own */}
        {pathname !== '/admin' && <BigV className="pointer-events-none absolute bottom-[136px] left-1/2 -z-10 w-[132px] -translate-x-1/2 text-logo opacity-30 [@media(max-height:700px)]:hidden" />}
      </aside>

      {/* Phones and tablets */}
      <header className="no-print sticky top-0 z-40 border-b border-gray-100 bg-white pt-[env(safe-area-inset-top)] lg:hidden">
        <div className="flex h-14 items-center justify-between pl-4 pr-2">
          <Link href="/admin" aria-label="Home" className="flex min-h-11 items-center"><Logo className="h-8" /></Link>
          <button type="button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-controls="menu" aria-label={menuOpen ? 'Close menu' : 'Open menu'} className="flex h-11 w-11 items-center justify-center rounded-md text-gray-800 hover:bg-gray-100 active:bg-gray-200">
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
        {menuOpen && (
          <div id="menu" className="flex max-h-[calc(100dvh-56px)] flex-col overflow-y-auto rounded-b-xl bg-white pt-2 shadow-raised" onKeyDown={(e) => e.key === 'Escape' && setMenuOpen(false)}>
            <NavLinks onPick={() => setMenuOpen(false)} />
          </div>
        )}
      </header>
      {menuOpen && <div className="fixed inset-0 z-30 bg-gray-950/40 lg:hidden" onClick={() => setMenuOpen(false)} aria-hidden="true" />}

      <main key={pathname} className="enter min-w-0 px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-8 print:p-0">{children}</main>
    </div>
  );
};
