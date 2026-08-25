'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Table } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Search, Clock, FileText, ArrowUpDown, AlertTriangle } from 'lucide-react';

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
          <div className="flex flex-wrap gap-1.5">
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

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSortBy(sortBy === 'date' ? 'score' : 'date')}
              icon={<ArrowUpDown className="w-3.5 h-3.5 text-gray-500" />}
            >
              Sort by: <strong className="ml-1 capitalize text-gray-900">{sortBy}</strong>
            </Button>

            <div className="w-48 sm:w-60">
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

      {/* Main Table */}
      {loading ? (
        <div className="p-16 text-center text-sm text-gray-400 bg-white rounded-3xl border border-gray-100/90 shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
          <div className="animate-spin w-6 h-6 border-2 border-[#12C9C0] border-t-transparent rounded-full mx-auto mb-3" />
          Loading candidate assessment results...
        </div>
      ) : (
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
                  <div className="flex flex-wrap gap-1 text-[10px] font-mono font-semibold">
                    <span className="bg-blue-50 text-blue-800 px-2 py-0.5 rounded-full border border-blue-100" title="MySQL Theory">
                      SQL Th: {r.sectionScores?.mysql_theory?.passed}/{r.sectionScores?.mysql_theory?.total}
                    </span>
                    <span className="bg-[#E6FAF8] text-[#0F9688] px-2 py-0.5 rounded-full border border-teal-100" title="MySQL Practical">
                      SQL Pr: {r.sectionScores?.mysql_practical?.passed}/{r.sectionScores?.mysql_practical?.total}
                    </span>
                    <span className="bg-amber-50 text-amber-800 px-2 py-0.5 rounded-full border border-amber-100" title="Excel Formula">
                      Excel: {r.sectionScores?.excel_formula?.passed}/{r.sectionScores?.excel_formula?.total}
                    </span>
                    <span className="bg-purple-50 text-purple-800 px-2 py-0.5 rounded-full border border-purple-100" title="Power BI">
                      PBI: {r.sectionScores?.powerbi_looker?.passed}/{r.sectionScores?.powerbi_looker?.total}
                    </span>
                  </div>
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
      )}
    </div>
  );
}
