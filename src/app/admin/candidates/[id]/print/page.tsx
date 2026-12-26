'use client';

import React, { useState, useEffect } from 'react';
import { BRANDING } from '@/config/branding';
import { CATEGORIES, getCategory } from '@/config/categories';
import { Printer, ArrowLeft, FileText, List } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function CandidatePrintReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = React.use(params);
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [reportView, setReportView] = useState<'executive' | 'full'>('executive');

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
      <div className="p-12 text-center text-xs text-gray-500 font-mono">
        Preparing printable candidate assessment report...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="p-12 text-center text-xs text-red-600 font-mono">
        Candidate report not found.
      </div>
    );
  }

  // Calculate scores
  const totalQuestions = session.testTemplate?.testQuestions.length || 0;
  let passedCount = 0;
  let pendingCount = 0;
  const isPending = (r: any) => Boolean(r?.needsManualReview) && r.manualScore === null;
  const sectionScores: Record<string, { total: number; passed: number; pending: number; label: string }> = Object.fromEntries(
    CATEGORIES.map((c) => [c.id, { total: 0, passed: 0, pending: 0, label: c.reportLabel }])
  );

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
    if (isPending(r)) {
      pendingCount += 1;
      if (sectionScores[cat]) sectionScores[cat].pending += 1;
    }
  });
  const usedSections = Object.entries(sectionScores).filter(([, d]) => d.total > 0);
  const strengths = usedSections.filter(([, d]) => d.passed / d.total >= 0.6);
  const reviewAreas = usedSections.filter(([, d]) => d.passed / d.total < 0.6);

  const overallPercentage = totalQuestions > 0 ? Math.round((passedCount / totalQuestions) * 100) : 0;

  let timeTakenMinutes = 0;
  if (session.startedAt && session.submittedAt) {
    const diffMs = new Date(session.submittedAt).getTime() - new Date(session.startedAt).getTime();
    timeTakenMinutes = Math.max(1, Math.round(diffMs / (1000 * 60)));
  }

  const getRatingBadge = (pct: number) => {
    if (pct >= 80) return { label: 'STRONG HIRE / ADVANCED', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
    if (pct >= 60) return { label: 'COMPETENT / PASS', color: 'bg-teal-100 text-teal-800 border-teal-300' };
    if (pct >= 40) return { label: 'PARTIAL / NEEDS REVIEW', color: 'bg-amber-100 text-amber-800 border-amber-300' };
    return { label: 'BELOW BENCHMARK', color: 'bg-rose-100 text-rose-800 border-rose-300' };
  };

  const rating =
    session.status !== 'completed'
      ? { label: 'TEST NOT COMPLETED', color: 'bg-gray-100 text-gray-800 border-gray-300' }
      : pendingCount > 0
      ? { label: `PROVISIONAL: ${pendingCount} TO GRADE`, color: 'bg-amber-100 text-amber-800 border-amber-300' }
      : getRatingBadge(overallPercentage);
  const decided = session.status === 'completed' && pendingCount === 0;

  return (
    <div className="bg-white text-gray-900 font-sans max-w-4xl mx-auto p-4 sm:p-8 print:p-0 print:max-w-none print:w-full">
      {/* Top Action Toolbar (Hidden during Print) */}
      <div className="no-print mb-6 pb-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={() => window.history.back()}
          className="text-xs font-semibold text-gray-600 hover:text-gray-900 flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Candidate
        </button>

        <div className="flex items-center gap-3">
          {/* Format Toggle */}
          <div className="flex items-center bg-gray-100 p-1 rounded-lg border border-gray-200 text-xs font-medium">
            <button
              onClick={() => setReportView('executive')}
              className={`px-3 py-1 rounded-md flex items-center gap-1.5 transition-all cursor-pointer ${
                reportView === 'executive'
                  ? 'bg-white text-gray-900 shadow-xs font-bold'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5" /> 1-Page Summary
            </button>
            <button
              onClick={() => setReportView('full')}
              className={`px-3 py-1 rounded-md flex items-center gap-1.5 transition-all cursor-pointer ${
                reportView === 'full'
                  ? 'bg-white text-gray-900 shadow-xs font-bold'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <List className="w-3.5 h-3.5" /> Full Q&amp;A Log
            </button>
          </div>

          <Button
            onClick={() => window.print()}
            variant="primary"
            size="sm"
            icon={<Printer className="w-4 h-4" />}
          >
            Print / Save as PDF
          </Button>
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* PAGE 1: EXECUTIVE ASSESSMENT REPORT (Designed for 1-Page PDF) */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className="print:w-full">
        {/* Header Banner */}
        <div className="border-b-2 border-gray-900 pb-4 mb-4 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <img
              src={BRANDING.logoPath}
              alt={BRANDING.companyName}
              className="h-10 w-auto object-contain"
            />
            <div>
              <h1 className="text-base font-extrabold text-gray-900 uppercase tracking-tight">
                Candidate Assessment Evaluation Report
              </h1>
              <p className="text-[11px] text-gray-600 font-medium">
                {BRANDING.companyName} • Talent Acquisition &amp; Technical Screening
              </p>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[9px] uppercase font-bold text-gray-400 block">Report Ref / Code</span>
            <span className="font-mono text-xs font-bold text-gray-800 uppercase tracking-wider">
              {session.accessCode || session.id.slice(-8)}
            </span>
            <span className="text-[10px] text-gray-500 block mt-0.5">
              {session.submittedAt ? new Date(session.submittedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'Draft'}
            </span>
          </div>
        </div>

        {/* Candidate & Assessment Meta Info Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-gray-50 p-3 rounded-lg border border-gray-200 text-xs mb-4">
          <div>
            <span className="text-[10px] text-gray-500 uppercase font-bold block">Candidate</span>
            <p className="font-bold text-gray-900 text-sm mt-0.5 leading-tight">{session.candidateName}</p>
            <p className="text-[11px] text-gray-600 truncate">{session.candidateEmail || 'No email specified'}</p>
          </div>

          <div>
            <span className="text-[10px] text-gray-500 uppercase font-bold block">Role &amp; Assessment</span>
            <p className="font-bold text-gray-900 text-xs mt-0.5 leading-tight">{session.roleAppliedFor || 'Data Analyst'}</p>
            <p className="text-[11px] text-gray-600 truncate">{session.testTemplate?.name || 'Skill Assessment'}</p>
          </div>

          <div>
            <span className="text-[10px] text-gray-500 uppercase font-bold block">Time &amp; Duration</span>
            <p className="font-bold text-gray-900 text-xs mt-0.5">
              {timeTakenMinutes > 0 ? `${timeTakenMinutes} mins taken` : '--'}
            </p>
            <p className="text-[11px] text-gray-600">Limit: {session.testTemplate?.timeLimitMinutes || 60} mins</p>
          </div>

          <div>
            <span className="text-[10px] text-gray-500 uppercase font-bold block">Anti-Cheat Audit</span>
            <p className="font-bold text-xs mt-0.5">
              {session.tabSwitchCount > 0 ? (
                <span className="text-amber-800 font-bold">⚠️ {session.tabSwitchCount} tab switch(es)</span>
              ) : (
                <span className="text-emerald-700 font-bold">✓ Clean (0 switches)</span>
              )}
            </p>
            <p className="text-[10px] text-gray-500">Integrity Monitored</p>
          </div>
        </div>

        {/* Executive Score & Proficiency Level Card */}
        <div className="flex items-center justify-between p-3.5 bg-gradient-to-r from-gray-900 to-gray-800 text-white rounded-lg mb-4">
          <div className="space-y-1">
            <span className="text-[10px] uppercase tracking-widest text-gray-400 font-bold">
              Overall Candidate Score
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold font-mono text-[#18E6D2] leading-none">
                {overallPercentage}%
              </span>
              <span className="text-xs text-gray-300 font-medium">
                ({passedCount} out of {totalQuestions} marks)
              </span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] uppercase tracking-widest text-gray-400 font-bold block mb-1">
              Assessment Evaluation
            </span>
            <span className={`inline-block px-3 py-1 rounded text-[11px] font-extrabold tracking-wide uppercase border ${rating.color}`}>
              {rating.label}
            </span>
          </div>
        </div>

        {/* Section-Wise Performance Table */}
        <div className="mb-4">
          <h2 className="text-[11px] font-extrabold text-gray-900 uppercase tracking-wider mb-2 flex items-center justify-between">
            <span>Skill Category Breakdown</span>
            <span className="text-[10px] text-gray-500 font-normal">Auto-Evaluated &amp; Verified</span>
          </h2>
          <table className="w-full border-collapse border border-gray-200 text-xs">
            <thead>
              <tr className="bg-gray-100 border-b border-gray-300 text-gray-800 text-[10px] uppercase font-bold tracking-wider">
                <th className="p-2 text-left">Skill Domain</th>
                <th className="p-2 text-center w-24">Questions</th>
                <th className="p-2 text-center w-24">Score</th>
                <th className="p-2 text-left w-36">Proficiency</th>
                <th className="p-2 text-right w-20">Percentage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {usedSections.map(([key, data]) => {
                const pct = data.total > 0 ? Math.round((data.passed / data.total) * 100) : 0;
                let barColor = 'bg-rose-500';
                let statusLabel = 'Needs Training';
                if (pct >= 75) {
                  barColor = 'bg-[#0F9688]';
                  statusLabel = 'Proficient';
                } else if (pct >= 50) {
                  barColor = 'bg-teal-500';
                  statusLabel = 'Competent';
                } else if (pct >= 30) {
                  barColor = 'bg-amber-500';
                  statusLabel = 'Developing';
                }
                if (data.pending > 0) statusLabel = `${data.pending} to grade`;

                return (
                  <tr key={key} className="hover:bg-gray-50">
                    <td className="p-2 font-bold text-gray-900 text-xs">{data.label}</td>
                    <td className="p-2 text-center text-gray-600 font-mono">{data.total}</td>
                    <td className="p-2 text-center font-bold font-mono text-gray-900">{data.passed}/{data.total}</td>
                    <td className="p-2">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-gray-200 h-2 rounded-full overflow-hidden">
                          <div className={`h-full ${barColor}`} style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-[10px] text-gray-500 w-16 text-right font-medium">{statusLabel}</span>
                      </div>
                    </td>
                    <td className="p-2 text-right font-extrabold font-mono text-gray-900">{pct}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Candidate Evaluation Summary & Strengths */}
        <div className="grid grid-cols-2 gap-3 mb-4 text-xs">
          <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 space-y-1.5">
            <span className="font-extrabold text-[10px] uppercase tracking-wider text-gray-700 block">
              💡 Domain Strengths &amp; Highlights
            </span>
            <ul className="space-y-1 text-[11px] text-gray-700">
              {strengths.map(([k, d]) => (
                  <li key={k} className="flex items-center gap-1.5">
                    <span className="text-emerald-600 font-bold">✓</span>
                    <span>Demonstrated strong capability in <strong>{d.label.split('(')[0]}</strong> ({Math.round((d.passed / d.total) * 100)}%).</span>
                  </li>
                ))}
              {strengths.length === 0 && (
                <li className="text-gray-500 italic">No category reached 60%+ threshold.</li>
              )}
            </ul>
          </div>

          <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 space-y-1.5">
            <span className="font-extrabold text-[10px] uppercase tracking-wider text-gray-700 block">
              🎯 Areas for Technical Review
            </span>
            <ul className="space-y-1 text-[11px] text-gray-700">
              {reviewAreas.map(([k, d]) => (
                  <li key={k} className="flex items-center gap-1.5">
                    <span className="text-amber-600 font-bold">⚠️</span>
                    <span>Review recommended in <strong>{d.label.split('(')[0]}</strong> ({Math.round((d.passed / d.total) * 100)}%).</span>
                  </li>
                ))}
              {reviewAreas.length === 0 && (
                <li className="text-emerald-700 font-medium">All domains scored above 60% standard benchmark.</li>
              )}
            </ul>
          </div>
        </div>

        {/* Evaluator Sign-off & Recommendation Box */}
        <div className="border border-gray-300 rounded-lg p-3 text-xs bg-white">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <span className="text-[9px] uppercase font-bold text-gray-400 block mb-1">Hiring Recommendation</span>
              <div className="space-y-1 text-[11px] text-gray-800">
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" className="rounded" defaultChecked={decided && overallPercentage >= 65} />
                  <span>Recommend for Next Round</span>
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" className="rounded" defaultChecked={decided && overallPercentage >= 45 && overallPercentage < 65} />
                  <span>On Hold / Needs Interview</span>
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" className="rounded" defaultChecked={decided && overallPercentage < 45} />
                  <span>Do Not Proceed</span>
                </label>
              </div>
            </div>

            <div>
              <span className="text-[9px] uppercase font-bold text-gray-400 block mb-1">Evaluator Notes / Remarks</span>
              <div className="h-14 border border-dashed border-gray-300 rounded p-1.5 text-[10px] text-gray-500 font-mono">
                {pendingCount > 0 ? `${pendingCount} answer(s) still need manual grading.` : ''}
              </div>
            </div>

            <div>
              <span className="text-[9px] uppercase font-bold text-gray-400 block mb-1">Evaluator Sign-Off</span>
              <div className="pt-6 border-b border-gray-400" />
              <div className="flex justify-between text-[10px] text-gray-500 mt-1">
                <span>Authorized Signatory</span>
                <span>Date: ____________</span>
              </div>
            </div>
          </div>
        </div>

        {/* Confidentiality Footer */}
        <div className="mt-4 pt-2 border-t border-gray-200 flex items-center justify-between text-[9px] text-gray-400 font-mono">
          <span>Generated by {BRANDING.appName} • {BRANDING.companyName}</span>
          <span>Confidential Assessment Document • Page 1 of {reportView === 'full' ? 'N' : '1'}</span>
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* PAGE 2+: FULL DETAILED QUESTION & ANSWER BREAKDOWN LOG        */}
      {/* (Only rendered/printed when "Full Q&A Log" is selected)       */}
      {/* ───────────────────────────────────────────────────────────── */}
      {reportView === 'full' && (
        <div className="mt-8 pt-8 border-t-2 border-gray-300 page-break-after-always">
          <div className="mb-4">
            <h2 className="text-sm font-extrabold text-gray-900 uppercase tracking-wide">
              Detailed Question &amp; Response Audit Log
            </h2>
            <p className="text-xs text-gray-500">Comprehensive breakdown of all candidate submissions and reference answers.</p>
          </div>

          <div className="space-y-4">
            {session.testTemplate?.testQuestions.map((tq: any, idx: number) => {
              const q = tq.question;
              const resp = responsesByQuestionId[q.id];
              const isPassed = resp?.manualScore === 'pass' || (resp?.manualScore === null && resp?.autoScore === 'pass');
              const isPartial = resp?.manualScore === 'partial';

              return (
                <div key={q.id} className="p-3.5 border border-gray-300 rounded-md text-xs space-y-2 page-break-inside-avoid bg-white">
                  <div className="flex items-center justify-between border-b border-gray-200 pb-1.5">
                    <span className="font-bold text-gray-900">
                      Q{idx + 1}. [{getCategory(q.category).label}] • <span className="capitalize font-normal text-gray-600">{q.difficulty}</span>
                    </span>
                    <span className={`font-bold font-mono text-[11px] px-2 py-0.5 rounded ${
                      isPassed ? 'bg-emerald-100 text-emerald-800' : isPartial || isPending(resp) ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {isPassed ? '✓ PASS' : isPartial ? '½ PARTIAL' : isPending(resp) ? 'TO GRADE' : '✗ FAIL'}
                    </span>
                  </div>

                  <p className="font-medium text-gray-900 text-xs whitespace-pre-line">{q.questionText}</p>

                  <div className="bg-gray-50 p-2.5 rounded border border-gray-200 font-mono text-[11px]">
                    <span className="font-bold text-gray-500 block text-[10px] uppercase mb-0.5">Candidate Response:</span>
                    <p className="text-gray-900 whitespace-pre-wrap">{resp?.answer || '(No response submitted)'}</p>
                  </div>

                  {q.correctAnswer && (
                    <div className="text-[11px] text-gray-700 bg-blue-50/50 p-2 rounded border border-blue-100">
                      <strong className="text-blue-900">Expected Reference:</strong> {q.correctAnswer}
                    </div>
                  )}

                  {resp?.manualNotes && (
                    <div className="text-[11px] bg-amber-50 p-2 rounded border border-amber-200 text-amber-900">
                      <strong>Interviewer Remarks:</strong> {resp.manualNotes}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
