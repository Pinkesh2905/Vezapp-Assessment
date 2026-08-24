'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Table } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Plus, Clock, FileText } from 'lucide-react';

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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Test Templates</h1>
          <p className="text-xs text-gray-500 mt-1">
            Build and manage reusable assessment templates with section configurations and time limits.
          </p>
        </div>
        <Link href="/admin/tests/new">
          <Button icon={<Plus className="w-4 h-4" />}>Create Test Template</Button>
        </Link>
      </div>

      {loading ? (
        <div className="p-12 text-center text-sm text-gray-500 bg-white rounded-lg border border-gray-200">
          Loading test templates...
        </div>
      ) : (
        <Table
          headers={['Template Name', 'Total Questions', 'Time Limit', 'Category Breakdown', 'Assigned Candidates', 'Status']}
          emptyText="No test templates found. Build your first template to begin candidate testing."
        >
          {templates.map((tpl) => (
            <tr key={tpl.id} className="hover:bg-gray-50/60 transition-colors">
              <td className="px-4 py-3">
                <p className="text-xs font-bold text-gray-900">{tpl.name}</p>
                {tpl.description && <p className="text-[11px] text-gray-500 line-clamp-1 mt-0.5">{tpl.description}</p>}
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-xs font-semibold text-gray-800">
                {tpl._count?.testQuestions || 0} Questions
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-700">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-gray-400" />
                  {tpl.timeLimitMinutes} mins
                </span>
              </td>
              <td className="px-4 py-3 text-xs text-gray-600">
                <div className="flex flex-wrap gap-1 text-[11px]">
                  <span className="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded">MySQL Th: {tpl.mysqlTheoryCount}</span>
                  <span className="bg-[#E6FAF8] text-[#0F9688] px-1.5 py-0.5 rounded">MySQL Pr: {tpl.mysqlPracticalCount}</span>
                  <span className="bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded">Excel: {tpl.excelFormulaCount}</span>
                  <span className="bg-purple-50 text-purple-700 px-1.5 py-0.5 rounded">PBI: {tpl.powerbiCount}</span>
                </div>
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-700">
                {tpl._count?.sessions || 0} candidates
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                {tpl.isActive ? <Badge variant="teal" size="sm">Active</Badge> : <Badge variant="gray" size="sm">Inactive</Badge>}
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
