'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  HelpCircle, 
  FileCheck2, 
  Users, 
  BarChart3, 
  ClipboardCheck 
} from 'lucide-react';
import { clsx } from 'clsx';

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { label: 'Question Bank', href: '/admin/questions', icon: HelpCircle },
  { label: 'Test Templates', href: '/admin/tests', icon: FileCheck2 },
  { label: 'Candidates & Sessions', href: '/admin/candidates', icon: Users },
  { label: 'Results Dashboard', href: '/admin/results', icon: BarChart3 },
  { label: 'Manual Grading', href: '/admin/grading', icon: ClipboardCheck },
];

export const AdminSidebar: React.FC = () => {
  const pathname = usePathname();

  return (
    <aside className="no-print w-64 bg-white border-r border-gray-200 min-h-screen flex flex-col shrink-0">
      <div className="p-4 border-b border-gray-100 flex items-center gap-3">
        {/* Logo loaded from static branding directory */}
        <img
          src="/branding/vezapp-logo.png"
          alt="Vezapp Solutions"
          className="h-9 w-auto object-contain"
        />
        <div className="flex flex-col">
          <span className="font-bold text-sm text-gray-900 leading-tight">Vezapp</span>
          <span className="text-[10px] text-gray-500 font-medium">Assessment Admin</span>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1">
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
              className={clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-md text-xs font-semibold transition-colors',
                isActive
                  ? 'bg-[#E6FAF8] text-gray-900 border-l-4 border-[#18E6D2]'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              )}
            >
              <Icon className={clsx('w-4 h-4', isActive ? 'text-[#0F9688]' : 'text-gray-400')} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-gray-100 text-[11px] text-gray-400 text-center">
        Vezapp Candidates Test v1.0
      </div>
    </aside>
  );
};
