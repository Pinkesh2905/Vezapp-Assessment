'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, User, ChevronDown } from 'lucide-react';

export const AdminHeader: React.FC = () => {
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
    <header className="no-print h-[72px] bg-white/85 backdrop-blur-md border-b border-teal-100/70 px-6 sm:px-8 flex items-center justify-between shrink-0 relative z-20">
      {/* Portal Title */}
      <div className="flex items-center gap-3">
        <h1 className="text-sm sm:text-base font-bold text-gray-900 tracking-tight">
          HR &amp; Interviewer Portal
        </h1>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-3">
        {/* Admin User Profile Dropdown Button */}
        <button
          type="button"
          className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs sm:text-sm font-semibold text-gray-700 shadow-2xs transition-all cursor-pointer"
        >
          <User className="w-4 h-4 text-gray-500" />
          <span>Admin User</span>
          <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
        </button>

        {/* Logout Button */}
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs sm:text-sm font-semibold text-gray-700 shadow-2xs transition-all active:scale-[0.98] cursor-pointer hover:border-gray-300"
        >
          <LogOut className="w-4 h-4 text-gray-500" />
          <span>Logout</span>
        </button>
      </div>
    </header>
  );
};
