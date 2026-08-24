'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Table } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Search, Clock, FileText, ArrowUpDown, AlertTriangle, CheckCircle } from 'lucide-react';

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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Assessment Results Dashboard</h1>
          <p className="text-xs text-gray-500 mt-1">
            Review candidate scores, section-wise breakdown, time spent, and audit flags.
          </p>
        </div>
      </div>

      <Card className="!p-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1 border-b md:border-b-0 pb-2 md:pb-0 border-gray-100">
            {['all', 'completed', 'in_progress', 'not_started'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                  statusFilter === st
                    ? 'bg-[#18E6D2] text-gray-900 font-semibold'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {st.replace('_', ' ')}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSortBy(sortBy === 'date' ? 'score' : 'date')}
              icon={<ArrowUpDown className="w-3.5 h-3.5 text-gray-500" />}
            >
              Sort by: <strong className="ml-1 capitalize text-gray-800">{sortBy}</strong>
            </Button>

            <div className="w-48 sm:w-60">
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search candidate..."
                className="text-xs"
              />
            </div>
          </div>
        </div>
      </Card>

      {loading ? (
        <div className="p-12 text-center text-sm text-gray-500 bg-white rounded-lg border border-gray-200">
          Loading candidate assessment results...
        </div>
      ) : (
        <Table
          headers={['Candidate', 'Assigned Test', 'Overall Score', 'Section Scores', 'Time Spent', 'Status', 'Audit Flags', 'Actions']}
          emptyText="No assessment records found matching your filters."
        >
          {filteredResults.map((r) => (
            <tr key={r.id} className="hover:bg-gray-50/60 transition-colors">
              <td className="px-4 py-3">
                <p className="text-xs font-bold text-gray-900">{r.candidateName}</p>
                {r.candidateEmail && <p className="text-[11px] text-gray-500">{r.candidateEmail}</p>}
                <p className="text-[10px] text-gray-400 mt-0.5">{r.roleAppliedFor || 'Data Analyst'}</p>
              </td>

              <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-800 font-medium">
                {r.templateName}
              </td>

              <td className="px-4 py-3 whitespace-nowrap">
                <div className="flex items-center gap-2">
                  {getScoreBadge(r.scorePercentage, r.status)}
                  {r.status === 'completed' && (
                    <span className="text-[11px] text-gray-500 font-mono">
                      ({r.passedCount}/{r.totalQuestions})
                    </span>
                  )}
                </div>
                {r.pendingReviewCount > 0 && (
                  <span className="inline-block mt-1 text-[10px] text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded font-semibold border border-amber-200">
                    {r.pendingReviewCount} pending review
                  </span>
                )}
              </td>

              <td className="px-4 py-3 text-xs text-gray-600">
                {r.status === 'completed' ? (
                  <div className="flex flex-wrap gap-1 text-[10px] font-mono">
                    <span className="bg-blue-50 text-blue-800 px-1.5 py-0.5 rounded" title="MySQL Theory">
                      SQL Th: {r.sectionScores?.mysql_theory?.passed}/{r.sectionScores?.mysql_theory?.total}
                    </span>
                    <span className="bg-[#E6FAF8] text-[#0F9688] px-1.5 py-0.5 rounded" title="MySQL Practical">
                      SQL Pr: {r.sectionScores?.mysql_practical?.passed}/{r.sectionScores?.mysql_practical?.total}
                    </span>
                    <span className="bg-amber-50 text-amber-800 px-1.5 py-0.5 rounded" title="Excel Formula">
                      Excel: {r.sectionScores?.excel_formula?.passed}/{r.sectionScores?.excel_formula?.total}
                    </span>
                    <span className="bg-purple-50 text-purple-800 px-1.5 py-0.5 rounded" title="Power BI">
                      PBI: {r.sectionScores?.powerbi_looker?.passed}/{r.sectionScores?.powerbi_looker?.total}
                    </span>
                  </div>
                ) : (
                  <span className="text-gray-400 text-xs">--</span>
                )}
              </td>

              <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-700">
                {r.timeTakenMinutes > 0 ? (
                  <span className="inline-flex items-center gap-1 font-mono text-xs">
                    <Clock className="w-3.5 h-3.5 text-gray-400" />
                    {r.timeTakenMinutes} mins
                  </span>
                ) : (
                  <span className="text-gray-400">--</span>
                )}
              </td>

              <td className="px-4 py-3 whitespace-nowrap">
                {r.status === 'completed' ? (
                  <Badge variant="teal" size="sm">Completed</Badge>
                ) : r.status === 'in_progress' ? (
                  <Badge variant="amber" size="sm">In Progress</Badge>
                ) : (
                  <Badge variant="gray" size="sm">Not Started</Badge>
                )}
              </td>

              <td className="px-4 py-3 whitespace-nowrap text-xs">
                {r.tabSwitchCount > 0 ? (
                  <span className="inline-flex items-center gap-1 text-amber-800 bg-amber-50 px-2 py-0.5 rounded text-[11px] font-semibold border border-amber-200">
                    <AlertTriangle className="w-3 h-3 text-amber-600" /> {r.tabSwitchCount} tab switches
                  </span>
                ) : (
                  <span className="text-gray-400 text-xs">None</span>
                )}
              </td>

              <td className="px-4 py-3 whitespace-nowrap">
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
