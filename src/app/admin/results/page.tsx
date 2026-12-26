'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Table } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { SectionChips } from '@/components/admin/SectionChips';
import { Clock, FileText, ArrowUpDown, AlertTriangle } from 'lucide-react';

export default function ResultsDashboardPage() {
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'date' | 'score'>('date');

  const fetchResults = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.append('status', statusFilter);

      const res = await fetch(`/api/results?${params.toString()}`);
      const data = await res.json();
      if (data.success) setResults(data.results);
    } catch (err) {
      console.error('Failed to fetch results:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResults();
  }, [statusFilter]);

  const filteredResults = results
    .filter((r) => {
      if (!searchTerm) return true;
      const term = searchTerm.toLowerCase();
      return (
        r.candidateName.toLowerCase().includes(term) ||
        (r.candidateEmail && r.candidateEmail.toLowerCase().includes(term)) ||
        r.templateName.toLowerCase().includes(term)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'score') return b.scorePercentage - a.scorePercentage;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const getScoreBadge = (pct: number, status: string) => {
    if (status !== 'completed') {
      return <Badge variant="gray">--</Badge>;
    }
    if (pct >= 80) return <Badge variant="teal" size="md">🌟 {pct}%</Badge>;
    if (pct >= 60) return <Badge variant="green" size="md">{pct}%</Badge>;
    if (pct >= 40) return <Badge variant="amber" size="md">{pct}%</Badge>;
    return <Badge variant="red" size="md">{pct}%</Badge>;
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">
            Assessment Results Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 font-normal mt-1">
            Review candidate scores, section-wise breakdown, time spent, and audit flags.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-3xl border border-gray-100/90 shadow-[0_2px_16px_rgba(0,0,0,0.02)] p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1.5 overflow-x-auto pb-1 max-w-full">
            {['all', 'completed', 'in_progress', 'not_started'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-2 text-xs font-bold rounded-xl sm:rounded-2xl capitalize transition-all cursor-pointer ${
                  statusFilter === st
                    ? 'bg-gradient-to-r from-[#12c5bb] to-[#10b8b2] text-white shadow-[0_4px_14px_rgba(18,197,187,0.25)]'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                {st.replace('_', ' ')}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3 w-full md:w-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSortBy(sortBy === 'date' ? 'score' : 'date')}
              className="w-full sm:w-auto justify-between sm:justify-center"
              icon={<ArrowUpDown className="w-3.5 h-3.5 text-gray-500" />}
            >
              Sort: <strong className="ml-1 capitalize text-gray-900">{sortBy}</strong>
            </Button>

            <div className="w-full sm:w-60">
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search candidate..."
                className="text-xs !min-h-[40px]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Content: Mobile Stacked Cards (<md) vs Desktop Table (>=md) */}
      {loading ? (
        <div className="p-16 text-center text-sm text-gray-400 bg-white rounded-3xl border border-gray-100/90 shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
          <div className="animate-spin w-6 h-6 border-2 border-[#12C9C0] border-t-transparent rounded-full mx-auto mb-3" />
          Loading candidate assessment results...
        </div>
      ) : filteredResults.length === 0 ? (
        <div className="p-12 text-center text-sm text-gray-400 bg-white rounded-3xl border border-gray-100/90 shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
          No assessment records found matching your filters.
        </div>
      ) : (
        <>
          {/* Mobile Stacked Cards View (<md) */}
          <div className="space-y-3.5 block md:hidden">
            {filteredResults.map((r) => (
              <div
                key={r.id}
                className="bg-white rounded-2xl border border-gray-100/90 shadow-[0_2px_14px_rgba(0,0,0,0.03)] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-900 truncate">{r.candidateName}</p>
                    {r.candidateEmail && (
                      <p className="text-xs text-gray-400 font-medium truncate">{r.candidateEmail}</p>
                    )}
                    <p className="text-[11px] text-gray-500 font-medium mt-0.5">
                      {r.roleAppliedFor || 'Data Analyst'} • <span className="font-bold text-gray-700">{r.templateName}</span>
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {getScoreBadge(r.scorePercentage, r.status)}
                    <span className="text-[10.5px] text-gray-400 font-mono">
                      {r.status === 'completed' ? `${r.passedCount}/${r.totalQuestions}` : r.status.replace('_', ' ')}
                    </span>
                    {r.pendingReviewCount > 0 && (
                      <span className="text-[10px] text-amber-800 font-bold">{r.pendingReviewCount} pending review</span>
                    )}
                  </div>
                </div>

                {/* Section breakdown badges */}
                {r.status === 'completed' && (
                  <div className="p-2.5 bg-[#F8FBFC] rounded-xl border border-gray-100 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-gray-500 font-semibold">
                      <span>Section Scores:</span>
                      {r.timeTakenMinutes > 0 && (
                        <span className="flex items-center gap-1 font-mono text-gray-600">
                          <Clock className="w-3 h-3 text-gray-400" />
                          {r.timeTakenMinutes} mins
                        </span>
                      )}
                    </div>
                    <SectionChips scores={r.sectionScores} />
                  </div>
                )}

                {/* Tab switch warning if any */}
                {r.tabSwitchCount > 0 && (
                  <div className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-xl border border-amber-200 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>{r.tabSwitchCount} anti-cheat tab switches detected</span>
                  </div>
                )}

                <div className="pt-2 border-t border-gray-50">
                  <Link href={`/admin/candidates/${r.id}`} className="block w-full">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full !min-h-[44px]"
                      icon={<FileText className="w-3.5 h-3.5 text-gray-600" />}
                    >
                      View Detailed Evaluation Report
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table View (>=md) */}
          <div className="hidden md:block">
            <Table
              headers={['Candidate', 'Assigned Test', 'Overall Score', 'Section Scores', 'Time Spent', 'Status', 'Audit Flags', 'Actions']}
              emptyText="No assessment records found matching your filters."
            >
              {filteredResults.map((r) => (
                <tr key={r.id} className="hover:bg-[#F8FBFC] transition-colors">
                  <td className="px-5 py-4">
                    <p className="text-xs sm:text-sm font-bold text-gray-900">{r.candidateName}</p>
                    {r.candidateEmail && <p className="text-xs text-gray-400 font-medium">{r.candidateEmail}</p>}
                    <p className="text-[11px] text-gray-400 mt-0.5">{r.roleAppliedFor || 'Data Analyst'}</p>
                  </td>

                  <td className="px-5 py-4 whitespace-nowrap text-xs text-gray-800 font-bold">
                    {r.templateName}
                  </td>

                  <td className="px-5 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      {getScoreBadge(r.scorePercentage, r.status)}
                      {r.status === 'completed' && (
                        <span className="text-[11px] text-gray-400 font-mono font-medium">
                          ({r.passedCount}/{r.totalQuestions})
                        </span>
                      )}
                    </div>
                    {r.pendingReviewCount > 0 && (
                      <span className="inline-block mt-1 text-[10px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full font-bold border border-amber-200">
                        {r.pendingReviewCount} pending review
                      </span>
                    )}
                  </td>

                  <td className="px-5 py-4 text-xs text-gray-600">
                    {r.status === 'completed' ? (
                      <SectionChips scores={r.sectionScores} />
                    ) : (
                      <span className="text-gray-400 text-xs">--</span>
                    )}
                  </td>

                  <td className="px-5 py-4 whitespace-nowrap text-xs text-gray-700 font-medium">
                    {r.timeTakenMinutes > 0 ? (
                      <span className="inline-flex items-center gap-1.5 bg-gray-50 px-2.5 py-1 rounded-full border border-gray-100 font-mono text-xs">
                        <Clock className="w-3.5 h-3.5 text-gray-400" />
                        {r.timeTakenMinutes} mins
                      </span>
                    ) : (
                      <span className="text-gray-400">--</span>
                    )}
                  </td>

                  <td className="px-5 py-4 whitespace-nowrap">
                    {r.status === 'completed' ? (
                      <Badge variant="teal" size="sm">Completed</Badge>
                    ) : r.status === 'in_progress' ? (
                      <Badge variant="amber" size="sm">In Progress</Badge>
                    ) : (
                      <Badge variant="gray" size="sm">Not Started</Badge>
                    )}
                  </td>

                  <td className="px-5 py-4 whitespace-nowrap text-xs">
                    {r.tabSwitchCount > 0 ? (
                      <span className="inline-flex items-center gap-1.5 text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full text-[11px] font-bold border border-amber-200">
                        <AlertTriangle className="w-3 h-3 text-amber-600" /> {r.tabSwitchCount} tab switches
                      </span>
                    ) : (
                      <span className="text-gray-400 font-medium text-xs">None</span>
                    )}
                  </td>

                  <td className="px-5 py-4 whitespace-nowrap">
                    <Link href={`/admin/candidates/${r.id}`}>
                      <Button variant="outline" size="sm" icon={<FileText className="w-3.5 h-3.5 text-gray-600" />}>
                        View Report
                      </Button>
                    </Link>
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
