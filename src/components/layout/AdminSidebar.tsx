'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutGrid, 
  HelpCircle, 
  FileText, 
  Users, 
  BarChart2, 
  ClipboardCheck,
  ChevronsLeft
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

export const AdminSidebar: React.FC<{ className?: string }> = ({ className }) => {
  const pathname = usePathname();

  return (
    <aside className={clsx("no-print w-64 bg-white/85 backdrop-blur-md border-r border-teal-100/70 min-h-screen hidden md:flex flex-col justify-between shrink-0 selection:bg-[#18E6D2]/30 relative z-20", className)}>
      {/* Top Branding Section */}
      <div>
        <div className="p-5 pb-4 flex flex-col items-start gap-1">
          <Link href="/admin" className="flex items-center gap-2 group">
            <img
              src={BRANDING.logoPath}
              alt="Vezapp Solutions"
              className="h-10 w-auto object-contain transition-transform group-hover:scale-105"
            />
          </Link>
          <span className="text-xs text-gray-400 font-medium tracking-wide pl-1">
            Assessment Admin
          </span>
        </div>

        {/* Navigation List */}
        <nav className="p-3 space-y-1.5 mt-2">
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
                  'flex items-center justify-between px-3.5 py-3 rounded-2xl text-sm font-semibold transition-all group',
                  isActive
                    ? 'bg-[#EDFAF8] text-gray-900'
                    : 'text-gray-600 hover:bg-gray-50/80 hover:text-gray-900'
                )}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={clsx(
                      'w-7 h-7 rounded-xl flex items-center justify-center transition-colors',
                      isActive
                        ? 'bg-[#D6F5F1] text-[#0DB3AC]'
                        : 'text-gray-500 group-hover:text-gray-800'
                    )}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className={clsx(isActive ? 'font-bold text-gray-950' : 'font-medium')}>
                    {item.label}
                  </span>
                </div>

                {/* Active Indicator Dot */}
                {isActive && (
                  <span className="w-2 h-2 rounded-full bg-[#12C9C0] shrink-0" />
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Profile / Version Footer */}
      <div className="p-4 border-t border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[#081B3A] text-white font-bold flex items-center justify-center text-sm shadow-xs">
            N
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-xs text-gray-900 leading-tight">
              Vezapp Candidates Test
            </span>
            <span className="text-[11px] text-gray-400 font-medium">
              v1.0
            </span>
          </div>
        </div>

        <button
          type="button"
          className="w-7 h-7 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-400 hover:text-gray-600 flex items-center justify-center transition-colors shadow-2xs"
          title="Collapse Sidebar"
          aria-label="Collapse Sidebar"
        >
          <ChevronsLeft className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
