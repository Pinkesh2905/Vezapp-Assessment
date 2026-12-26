'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  LayoutGrid, 
  HelpCircle, 
  FileText, 
  Users, 
  BarChart2, 
  ClipboardCheck, 
  X, 
  LogOut 
} from 'lucide-react';
import { clsx } from 'clsx';
import { BRANDING } from '@/config/branding';

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/admin', icon: LayoutGrid },
  { label: 'Question Bank', href: '/admin/questions', icon: HelpCircle },
  { label: 'Test Templates', href: '/admin/tests', icon: FileText },
  { label: 'Candidates & Sessions', href: '/admin/candidates', icon: Users },
  { label: 'Results Dashboard', href: '/admin/results', icon: BarChart2 },
  { label: 'Manual Grading', href: '/admin/grading', icon: ClipboardCheck },
];

interface MobileNavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MobileNavDrawer: React.FC<MobileNavDrawerProps> = ({ isOpen, onClose }) => {
  const pathname = usePathname();
  const router = useRouter();

  // Close on escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  // Close when pathname changes
  useEffect(() => {
    onClose();
  }, [pathname]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    onClose();
    router.push('/admin/login');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 md:hidden flex">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs transition-opacity duration-300"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <div className="relative w-[280px] max-w-[85vw] bg-white h-full shadow-2xl flex flex-col justify-between z-10 animate-in slide-in-from-left duration-250">
        {/* Top Header */}
        <div>
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <Link href="/admin" onClick={onClose} className="flex items-center gap-2">
              <img
                src={BRANDING.logoPath}
                alt="Vezapp Solutions"
                className="h-8 w-auto object-contain"
              />
            </Link>

            <button
              type="button"
              onClick={onClose}
              className="w-11 h-11 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-500 hover:text-gray-900 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="px-4 py-2 bg-[#F8FBFC] border-b border-gray-100">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
              Assessment Admin Navigation
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1.5 overflow-y-auto max-h-[calc(100vh-210px)]">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/admin'
                  ? pathname === '/admin'
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={clsx(
                    'flex items-center justify-between px-3.5 py-3 rounded-2xl text-sm font-semibold transition-all min-h-[48px]',
                    isActive
                      ? 'bg-[#EDFAF8] text-gray-900 shadow-2xs'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={clsx(
                        'w-8 h-8 rounded-xl flex items-center justify-center transition-colors shrink-0',
                        isActive
                          ? 'bg-[#D6F5F1] text-[#0DB3AC]'
                          : 'text-gray-500 bg-gray-50'
                      )}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className={clsx(isActive ? 'font-bold text-gray-950' : 'font-medium')}>
                      {item.label}
                    </span>
                  </div>

                  {isActive && (
                    <span className="w-2 h-2 rounded-full bg-[#12C9C0] shrink-0" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Drawer Bottom Profile & Logout */}
        <div className="p-4 border-t border-gray-100 bg-[#F8FBFC] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#081B3A] text-white font-bold flex items-center justify-center text-sm shadow-xs">
                A
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-xs text-gray-900 leading-tight">
                  Admin User
                </span>
                <span className="text-[11px] text-gray-400 font-medium">
                  HR &amp; Interviewer
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 min-h-[44px] py-2 px-3 rounded-xl border border-gray-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-xs font-bold text-gray-700 hover:text-rose-600 shadow-2xs transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
};
