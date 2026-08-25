'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, User } from 'lucide-react';
import { Button } from '@/components/ui/Button';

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
    <header className="no-print h-16 bg-white border-b border-gray-200 px-6 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-2">
        <h1 className="text-sm font-semibold text-gray-800">HR & Interviewer Portal</h1>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-xs text-gray-600 bg-gray-50 px-3 py-1.5 rounded-full border border-gray-200">
          <User className="w-3.5 h-3.5 text-gray-500" />
          <span className="font-semibold text-gray-800">Admin User</span>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleLogout}
          icon={<LogOut className="w-3.5 h-3.5 text-gray-500" />}
        >
          Logout
        </Button>
      </div>
    </header>
  );
};
