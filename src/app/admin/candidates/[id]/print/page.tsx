'use client';

import React, { useState, useEffect } from 'react';
import { BRANDING } from '@/config/branding';
import { Printer, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function CandidatePrintReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = React.use(params);
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/candidates/${id}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setSession(data.session);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="p-8 text-center text-xs text-gray-500 font-mono">
        Preparing printable candidate assessment report...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="p-8 text-center text-xs text-red-600 font-mono">
        Candidate report not found.
      </div>
    );
  }

  // Calculate scores
  const totalQuestions = session.testTemplate?.testQuestions.length || 0;
  let passedCount = 0;
  const sectionScores: Record<string, { total: number; passed: number; label: string }> = {
    mysql_theory: { total: 0, passed: 0, label: 'MySQL Theory' },
    mysql_practical: { total: 0, passed: 0, label: 'MySQL Practical Sandbox' },
    excel_formula: { total: 0, passed: 0, label: 'Excel Formulas & Logic' },
    powerbi_looker: { total: 0, passed: 0, label: 'Power BI / Looker Studio' },
  };

  session.testTemplate?.testQuestions.forEach((tq: any) => {
    const cat = tq.question.category;
    if (sectionScores[cat]) sectionScores[cat].total += 1;
  });

  const responsesByQuestionId: Record<string, any> = {};
  session.responses.forEach((r: any) => {
    responsesByQuestionId[r.questionId] = r;
    const isPassed = r.manualScore === 'pass' || (r.manualScore === null && r.autoScore === 'pass');
    const isPartial = r.manualScore === 'partial';
    const cat = r.question.category;
    if (isPassed) {
      passedCount += 1;
      if (sectionScores[cat]) sectionScores[cat].passed += 1;
    } else if (isPartial) {
      passedCount += 0.5;
      if (sectionScores[cat]) sectionScores[cat].passed += 0.5;
    }
  });

  const overallPercentage = totalQuestions > 0 ? Math.round((passedCount / totalQuestions) * 100) : 0;

  let timeTakenMinutes = 0;
  if (session.startedAt && session.submittedAt) {
    const diffMs = new Date(session.submittedAt).getTime() - new Date(session.startedAt).getTime();
    timeTakenMinutes = Math.max(1, Math.round(diffMs / (1000 * 60)));
  }

  return (
    <div className="min-h-screen bg-white text-black p-6 sm:p-10 font-sans max-w-4xl mx-auto">
      {/* Top action toolbar (hidden during print) */}
      <div className="no-print mb-8 pb-4 border-b border-gray-200 flex items-center justify-between">
        <button
          onClick={() => window.history.back()}
          className="text-xs font-semibold text-gray-600 hover:text-black flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </button>

        <Button
          onClick={() => window.print()}
          variant="primary"
          size="sm"
          icon={<Printer className="w-4 h-4" />}
        >
          Print / Save as PDF
        </Button>
      </div>

      {/* Official Report Header */}
      <header className="border-b-2 border-gray-900 pb-6 mb-6 flex items-start justify-between">
        <div className="flex items-center gap-4">
          <img
            src={BRANDING.logoPath}
            alt={BRANDING.companyName}
            className="h-12 w-auto object-contain"
          />
          <div>
            <h1 className="text-xl font-bold text-gray-900 uppercase tracking-wide">
              Candidate Assessment Report
            </h1>
            <p className="text-xs text-gray-600 font-medium">{BRANDING.companyName}</p>
          </div>
        </div>

        <div className="text-right">
          <span className="text-[10px] uppercase font-bold text-gray-500">Assessment Score</span>
          <p className="text-2xl font-bold text-gray-900 font-mono">
            {overallPercentage}%{' '}
            <span className="text-xs font-normal text-gray-600">({passedCount}/{totalQuestions})</span>
          </p>
        </div>
      </header>

      {/* Candidate & Assessment Metadata */}
      <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-md border border-gray-200 text-xs mb-6">
        <div>
          <span className="text-gray-500">Candidate Name:</span>
          <p className="font-bold text-gray-900 text-sm mt-0.5">{session.candidateName}</p>
          <p className="text-gray-600 mt-0.5">{session.candidateEmail || 'No email specified'}</p>
        </div>

        <div>
          <span className="text-gray-500">Assessment Scope:</span>
          <p className="font-bold text-gray-900 mt-0.5">{session.testTemplate?.name}</p>
          <p className="text-gray-600 mt-0.5">Role: {session.roleAppliedFor || 'Data Analyst'}</p>
        </div>

        <div>
          <span className="text-gray-500">Date &amp; Time:</span>
          <p className="font-semibold text-gray-900 mt-0.5">
            {session.submittedAt ? new Date(session.submittedAt).toLocaleDateString() : 'In Progress'}
          </p>
          <p className="text-gray-600 mt-0.5">Duration: {timeTakenMinutes} minutes</p>
        </div>

        <div>
          <span className="text-gray-500">Anti-Cheat Tab Audit:</span>
          <p className="font-semibold text-gray-900 mt-0.5">
            {session.tabSwitchCount > 0 ? (
              <span className="text-amber-800 font-bold">⚠️ {session.tabSwitchCount} tab switch(es) logged</span>
            ) : (
              <span className="text-emerald-700">Clean (0 tab switches)</span>
            )}
          </p>
        </div>
      </div>

      {/* Section-wise Scores Table */}
      <div className="mb-8">
        <h2 className="text-xs font-bold text-gray-900 uppercase tracking-wide mb-2">
          Section-Wise Performance Breakdown
        </h2>
        <table className="w-full border-collapse border border-gray-300 text-xs">
          <thead>
            <tr className="bg-gray-100 border-b border-gray-300 text-gray-800">
              <th className="p-2.5 text-left font-bold">Section</th>
              <th className="p-2.5 text-center font-bold">Questions</th>
              <th className="p-2.5 text-center font-bold">Score</th>
              <th className="p-2.5 text-right font-bold">Percentage</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(sectionScores).map(([key, data]) => {
              const pct = data.total > 0 ? Math.round((data.passed / data.total) * 100) : 0;
              return (
                <tr key={key} className="border-b border-gray-200">
                  <td className="p-2.5 font-medium text-gray-900">{data.label}</td>
                  <td className="p-2.5 text-center text-gray-700 font-mono">{data.total}</td>
                  <td className="p-2.5 text-center font-bold font-mono">{data.passed}/{data.total}</td>
                  <td className="p-2.5 text-right font-bold font-mono">{pct}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Detailed Question by Question Log */}
      <div className="space-y-6">
        <h2 className="text-xs font-bold text-gray-900 uppercase tracking-wide border-b border-gray-200 pb-2">
          Detailed Question &amp; Answer Log
        </h2>

        {session.testTemplate?.testQuestions.map((tq: any, idx: number) => {
          const q = tq.question;
          const resp = responsesByQuestionId[q.id];
          const isPassed = resp?.manualScore === 'pass' || (resp?.manualScore === null && resp?.autoScore === 'pass');
          const isPartial = resp?.manualScore === 'partial';

          return (
            <div key={q.id} className="p-4 border border-gray-300 rounded text-xs space-y-2.5 page-break-inside-avoid">
              <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                <span className="font-bold text-gray-800">
                  Q{idx + 1}. [{q.category.replace('_', ' ').toUpperCase()}] ({q.difficulty})
                </span>
                <span className="font-bold font-mono">
                  {isPassed ? '✓ PASS' : isPartial ? '½ PARTIAL' : '✗ FAIL'}
                </span>
              </div>

              <p className="font-medium text-gray-900">{q.questionText}</p>

              <div className="bg-gray-50 p-2.5 rounded border border-gray-200 font-mono text-[11px]">
                <span className="font-bold text-gray-500 block mb-1">Candidate Answer:</span>
                <p className="text-gray-900 whitespace-pre-wrap">{resp?.answer || '(No answer provided)'}</p>
              </div>

              {q.correctAnswer && (
                <div className="text-[11px] text-gray-600">
                  <strong className="text-gray-800">Reference:</strong> {q.correctAnswer}
                </div>
              )}

              {resp?.manualNotes && (
                <div className="text-[11px] bg-amber-50/60 p-2 rounded border border-amber-200 text-amber-900">
                  <strong>Interviewer Notes:</strong> {resp.manualNotes}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <footer className="mt-12 pt-4 border-t border-gray-300 text-center text-[10px] text-gray-400 font-mono">
        Generated by {BRANDING.appName} • {BRANDING.companyName} • Confidential
      </footer>
    </div>
  );
}
