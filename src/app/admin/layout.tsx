import React from 'react';
import { AdminSidebar } from '@/components/layout/AdminSidebar';
import { AdminHeader } from '@/components/layout/AdminHeader';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-900 print:bg-white print:p-0 print:block print:min-h-0">
      <AdminSidebar />
      <div className="flex-1 flex flex-col min-w-0 print:block print:p-0 print:w-full">
        <AdminHeader />
        <main className="flex-1 p-6 overflow-y-auto print:p-0 print:overflow-visible print:block print:w-full">{children}</main>
      </div>
    </div>
  );
}
