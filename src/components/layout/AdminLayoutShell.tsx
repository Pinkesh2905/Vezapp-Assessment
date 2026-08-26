'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { AdminSidebar } from './AdminSidebar';
import { AdminHeader } from './AdminHeader';
import { BrandBackground } from '@/components/ui/BrandBackground';

export const AdminLayoutShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();

  // If on login page, don't show the sidebar or header
  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen relative text-gray-900 print:bg-white print:p-0 print:block print:min-h-0">
      <BrandBackground showWatermark={true} />
      <AdminSidebar />
      <div className="flex-1 flex flex-col min-w-0 z-10 relative print:block print:p-0 print:w-full">
        <AdminHeader />
        <main className="flex-1 p-6 sm:p-8 md:p-10 overflow-y-auto print:p-0 print:overflow-visible print:block print:w-full">
          {children}
        </main>
      </div>
    </div>
  );
};
