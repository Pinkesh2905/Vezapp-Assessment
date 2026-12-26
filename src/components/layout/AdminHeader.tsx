'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, User, ChevronDown, Menu } from 'lucide-react';

interface AdminHeaderProps {
  onOpenMobileNav?: () => void;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({ onOpenMobileNav }) => {
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    router.push('/admin/login');
  };

  return (
    <header className="no-print h-16 sm:h-[72px] bg-white/85 backdrop-blur-md border-b border-teal-100/70 px-4 sm:px-8 flex items-center justify-between shrink-0 relative z-20">
      {/* Left: Hamburger (mobile) + Portal Title */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        {onOpenMobileNav && (
          <button
            type="button"
            onClick={onOpenMobileNav}
            className="md:hidden w-11 h-11 rounded-xl bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-2xs"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <h1 className="text-xs sm:text-base font-bold text-gray-900 tracking-tight truncate">
          HR &amp; Interviewer Portal
        </h1>
      </div>

      {/* Right: Action Buttons */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Admin User Profile Button */}
        <button
          type="button"
          className="inline-flex items-center justify-center gap-2 h-11 px-2.5 sm:px-4 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs sm:text-sm font-semibold text-gray-700 shadow-2xs transition-all cursor-pointer min-w-[44px]"
          title="Admin User"
        >
          <div className="w-6 h-6 rounded-full bg-[#081B3A] text-white text-xs font-bold flex items-center justify-center shrink-0">
            A
          </div>
          <span className="hidden sm:inline">Admin User</span>
          <ChevronDown className="w-3.5 h-3.5 text-gray-400 hidden sm:inline" />
        </button>

        {/* Logout Button */}
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center justify-center gap-2 h-11 px-2.5 sm:px-4 rounded-xl border border-gray-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-xs sm:text-sm font-semibold text-gray-700 hover:text-rose-600 shadow-2xs transition-all active:scale-[0.98] cursor-pointer min-w-[44px]"
          title="Sign out of admin portal"
          aria-label="Logout"
        >
          <LogOut className="w-4 h-4 text-gray-500 hover:text-rose-600 shrink-0" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
};
