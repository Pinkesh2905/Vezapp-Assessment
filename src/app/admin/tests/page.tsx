'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Table } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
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
        <Link href="/admin/tests/new">
          <Button icon={<Plus className="w-4 h-4" />}>Create Test Template</Button>
        </Link>
      </div>

      {loading ? (
        <div className="p-16 text-center text-sm text-gray-400 bg-white rounded-3xl border border-gray-100/90 shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
          <div className="animate-spin w-6 h-6 border-2 border-[#12C9C0] border-t-transparent rounded-full mx-auto mb-3" />
          Loading test templates...
        </div>
      ) : (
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
                <div className="flex flex-wrap gap-1 text-[11px] font-medium">
                  <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-100">MySQL Th: {tpl.mysqlTheoryCount}</span>
                  <span className="bg-[#E6FAF8] text-[#0F9688] px-2 py-0.5 rounded-full border border-teal-100">MySQL Pr: {tpl.mysqlPracticalCount}</span>
                  <span className="bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full border border-amber-100">Excel: {tpl.excelFormulaCount}</span>
                  <span className="bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full border border-purple-100">PBI: {tpl.powerbiCount}</span>
                </div>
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
      )}
    </div>
  );
}
