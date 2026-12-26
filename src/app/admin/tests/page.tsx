'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Table } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { SectionChips } from '@/components/admin/SectionChips';
import { Plus, Clock } from 'lucide-react';

export default function TestTemplatesPage() {
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/tests')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setTemplates(data.templates);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">
            Test Templates
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 font-normal mt-1">
            Build and manage reusable assessment templates with section configurations and time limits.
          </p>
        </div>
        <Link href="/admin/tests/new" className="w-full sm:w-auto">
          <Button className="w-full sm:w-auto" icon={<Plus className="w-4 h-4" />}>
            Create Test Template
          </Button>
        </Link>
      </div>

      {/* Content: Mobile Stacked Cards (<md) vs Desktop Table (>=md) */}
      {loading ? (
        <div className="p-16 text-center text-sm text-gray-400 bg-white rounded-3xl border border-gray-100/90 shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
          <div className="animate-spin w-6 h-6 border-2 border-[#12C9C0] border-t-transparent rounded-full mx-auto mb-3" />
          Loading test templates...
        </div>
      ) : templates.length === 0 ? (
        <div className="p-12 text-center text-sm text-gray-400 bg-white rounded-3xl border border-gray-100/90 shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
          No test templates found. Build your first template to begin candidate testing.
        </div>
      ) : (
        <>
          {/* Mobile Stacked Cards View (<md) */}
          <div className="space-y-3.5 block md:hidden">
            {templates.map((tpl) => (
              <div
                key={tpl.id}
                className="bg-white rounded-2xl border border-gray-100/90 shadow-[0_2px_14px_rgba(0,0,0,0.03)] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-gray-900">{tpl.name}</h3>
                    {tpl.description && (
                      <p className="text-xs text-gray-400 font-medium mt-0.5 line-clamp-2">
                        {tpl.description}
                      </p>
                    )}
                  </div>
                  <div>
                    {tpl.isActive ? (
                      <Badge variant="teal" size="sm">Active</Badge>
                    ) : (
                      <Badge variant="gray" size="sm">Inactive</Badge>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs text-gray-600 font-semibold flex-wrap">
                  <span className="bg-gray-50 px-2.5 py-1 rounded-xl border border-gray-100 text-gray-800 font-bold">
                    {tpl._count?.testQuestions || 0} Questions
                  </span>
                  <span className="inline-flex items-center gap-1.5 bg-gray-50 px-2.5 py-1 rounded-xl border border-gray-100 text-gray-700">
                    <Clock className="w-3.5 h-3.5 text-gray-400" />
                    {tpl.timeLimitMinutes} mins
                  </span>
                  <span className="text-gray-400 font-normal">
                    {tpl._count?.sessions || 0} candidates assigned
                  </span>
                </div>

                {/* Category breakdown chips */}
                <div className="pt-2 border-t border-gray-50">
                  <SectionChips counts={tpl.sectionCounts} />
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table View (>=md) */}
          <div className="hidden md:block">
            <Table
              headers={['Template Name', 'Total Questions', 'Time Limit', 'Category Breakdown', 'Assigned Candidates', 'Status']}
              emptyText="No test templates found. Build your first template to begin candidate testing."
            >
              {templates.map((tpl) => (
                <tr key={tpl.id} className="hover:bg-[#F8FBFC] transition-colors">
                  <td className="px-5 py-4">
                    <p className="text-xs sm:text-sm font-bold text-gray-900">{tpl.name}</p>
                    {tpl.description && <p className="text-xs text-gray-400 font-medium line-clamp-1 mt-0.5">{tpl.description}</p>}
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap text-xs font-bold text-gray-800">
                    {tpl._count?.testQuestions || 0} Questions
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap text-xs text-gray-700 font-medium">
                    <span className="inline-flex items-center gap-1.5 bg-gray-50 px-2.5 py-1 rounded-full border border-gray-100">
                      <Clock className="w-3.5 h-3.5 text-gray-400" />
                      {tpl.timeLimitMinutes} mins
                    </span>
                  </td>
                  <td className="px-5 py-4 text-xs text-gray-600">
                    <SectionChips counts={tpl.sectionCounts} />
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap text-xs text-gray-700 font-medium">
                    {tpl._count?.sessions || 0} candidates
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    {tpl.isActive ? <Badge variant="teal" size="sm">Active</Badge> : <Badge variant="gray" size="sm">Inactive</Badge>}
                  </td>
                </tr>
              ))}
            </Table>
          </div>
        </>
      )}
    </div>
  );
}
