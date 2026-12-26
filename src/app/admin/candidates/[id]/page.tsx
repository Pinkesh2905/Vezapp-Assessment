'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import { getCategory } from '@/config/categories';
import { 
  ArrowLeft, 
  Printer, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  Save, 
  FunctionSquare 
} from 'lucide-react';

export default function CandidateReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = React.use(params);
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [grades, setGrades] = useState<Record<string, { manualScore: string; manualNotes: string }>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [saveSuccessId, setSaveSuccessId] = useState<string | null>(null);

  const fetchSessionData = async () => {
    try {
      const res = await fetch(`/api/candidates/${id}`);
      const data = await res.json();
      if (data.success) {
        setSession(data.session);

        const initialGrades: Record<string, { manualScore: string; manualNotes: string }> = {};
        data.session.responses.forEach((resp: any) => {
          initialGrades[resp.id] = {
            manualScore: resp.manualScore || '',
            manualNotes: resp.manualNotes || '',
          };
        });
        setGrades(initialGrades);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessionData();
  }, [id]);

  const handleSaveGrade = async (responseId: string) => {
    setSavingId(responseId);
    try {
      const current = grades[responseId] || { manualScore: '', manualNotes: '' };
      const res = await fetch('/api/grading', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          responseId,
          manualScore: current.manualScore || null,
          manualNotes: current.manualNotes,
        }),
      });

      if (res.ok) {
        setSaveSuccessId(responseId);
        setTimeout(() => setSaveSuccessId(null), 2500);
        fetchSessionData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return (
      <div className="p-16 text-center text-sm text-gray-400 bg-white rounded-3xl border border-gray-100/90 shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
        <div className="animate-spin w-6 h-6 border-2 border-[#12C9C0] border-t-transparent rounded-full mx-auto mb-3" />
        Loading candidate report...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="p-12 text-center text-sm text-gray-400 bg-white rounded-3xl border border-gray-100/90 shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
        Candidate report not found.
      </div>
    );
  }

  // Calculate scores
  const totalQuestions = session.testTemplate?.testQuestions.length || 0;
  let passedCount = 0;
  const responsesByQuestionId: Record<string, any> = {};
  session.responses.forEach((r: any) => {
    responsesByQuestionId[r.questionId] = r;
    const isPassed = r.manualScore === 'pass' || (r.manualScore === null && r.autoScore === 'pass');
    const isPartial = r.manualScore === 'partial';
    if (isPassed) passedCount += 1;
    else if (isPartial) passedCount += 0.5;
  });

  const pendingCount = session.responses.filter((r: any) => r.needsManualReview && r.manualScore === null).length;
  const overallPercentage = totalQuestions > 0 ? Math.round((passedCount / totalQuestions) * 100) : 0;

  // Time taken
  let timeTakenMinutes = 0;
  if (session.startedAt && session.submittedAt) {
    const diffMs = new Date(session.submittedAt).getTime() - new Date(session.startedAt).getTime();
    timeTakenMinutes = Math.max(1, Math.round(diffMs / (1000 * 60)));
  }

  const getQuestionSectionBadge = (cat: string) => (
    <Badge variant={getCategory(cat).badge} size="sm">{getCategory(cat).label}</Badge>
  );

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Navigation Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Link href="/admin/results" className="w-full sm:w-auto">
          <Button variant="ghost" size="sm" className="w-full sm:w-auto justify-start sm:justify-center" icon={<ArrowLeft className="w-4 h-4" />}>
            Back to Results Dashboard
          </Button>
        </Link>
        <Link href={`/admin/candidates/${session.id}/print`} target="_blank" className="w-full sm:w-auto">
          <Button variant="outline" size="sm" className="w-full sm:w-auto justify-center" icon={<Printer className="w-4 h-4" />}>
            Print / Export PDF Report
          </Button>
        </Link>
      </div>

      {/* Candidate Overview Header Card */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100/90 shadow-[0_2px_18px_rgba(0,0,0,0.03)] p-4 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-gray-100 pb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#089C9A] bg-[#E7FAF7] px-3 py-1 rounded-full">
              Candidate Evaluation Report
            </span>
            <h1 className="text-xl sm:text-3xl font-extrabold text-gray-950 mt-3">{session.candidateName}</h1>
            <p className="text-xs sm:text-sm text-gray-400 font-medium mt-1">
              {session.candidateEmail || 'No email provided'} • Role: <strong className="text-gray-800">{session.roleAppliedFor || 'Data Analyst'}</strong>
            </p>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 w-full md:w-auto">
            <div>
              <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Overall Score</span>
              <p className="text-2xl sm:text-3xl font-extrabold text-gray-950 font-mono mt-0.5">
                {overallPercentage}%{' '}
                <span className="text-xs text-gray-400 font-sans font-medium">({passedCount}/{totalQuestions})</span>
              </p>
              {pendingCount > 0 && (
                <p className="text-xs font-bold text-amber-700 mt-0.5">{pendingCount} answer(s) still to grade</p>
              )}
            </div>

            <div className="h-12 w-px bg-gray-100" />

            <div className="text-right">
              <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Time Taken</span>
              <p className="text-sm font-bold text-gray-800 flex items-center justify-end gap-1.5 font-mono mt-1">
                <Clock className="w-4 h-4 text-gray-400" />
                {timeTakenMinutes > 0 ? `${timeTakenMinutes} mins` : '--'}
              </p>
            </div>
          </div>
        </div>

        {/* Assessment Details & Anti-cheat audit */}
        <div className="pt-6 grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs sm:text-sm">
          <div>
            <span className="text-gray-400 font-medium">Test Template:</span>
            <p className="font-bold text-gray-900 mt-1">{session.testTemplate?.name}</p>
          </div>

          <div>
            <span className="text-gray-400 font-medium">Completion Status:</span>
            <p className="font-bold text-gray-900 mt-1 capitalize flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${session.status === 'completed' ? 'bg-emerald-500' : session.status === 'in_progress' ? 'bg-amber-500' : 'bg-gray-300'}`} />
              {session.status.replace('_', ' ')}
            </p>
          </div>

          <div>
            <span className="text-gray-400 font-medium">Anti-Cheat Audit Flags:</span>
            <p className="font-bold text-gray-900 mt-1">
              {session.tabSwitchCount > 0 ? (
                <span className="text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200 font-bold inline-flex items-center gap-1">
                  ⚠️ {session.tabSwitchCount} tab switch(es) detected
                </span>
              ) : (
                <span className="text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100 inline-flex items-center gap-1 font-bold">
                  ✓ Clean session (0 tab switches)
                </span>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Section by section question responses */}
      <div className="space-y-6">
        <h2 className="text-lg font-bold text-gray-950">Question by Question Response Breakdown</h2>

        {session.testTemplate?.testQuestions.map((tq: any, idx: number) => {
          const q = tq.question;
          const resp = responsesByQuestionId[q.id];
          const currentGrade = resp ? grades[resp.id] : null;

          const isEffectivePass = resp?.manualScore === 'pass' || (resp?.manualScore === null && resp?.autoScore === 'pass');
          const isEffectiveFail = resp?.manualScore === 'fail' || (resp?.manualScore === null && resp?.autoScore === 'fail');
          const isEffectivePartial = resp?.manualScore === 'partial';
          const isPendingReview = resp?.needsManualReview && resp?.manualScore === null;

          // Parse query output if present
          let parsedOutput: any = null;
          if (resp?.queryOutput) {
            try {
              parsedOutput = JSON.parse(resp.queryOutput);
            } catch {
              // ignore
            }
          }

          return (
            <div key={q.id} className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100/90 shadow-[0_2px_18px_rgba(0,0,0,0.03)] p-4 sm:p-7 space-y-4 sm:space-y-5">
              {/* Question Header */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-gray-100 pb-3 sm:pb-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-gray-400 font-mono">Q{idx + 1}.</span>
                  {getQuestionSectionBadge(q.category)}
                  <span className="text-xs text-gray-400 capitalize font-medium">• {q.difficulty}</span>
                </div>

                <div>
                  {isEffectivePass && <Badge variant="green" size="sm">✓ Passed</Badge>}
                  {isEffectiveFail && <Badge variant="red" size="sm">✗ Failed</Badge>}
                  {isEffectivePartial && <Badge variant="amber" size="sm">½ Partial</Badge>}
                  {isPendingReview && <Badge variant="amber" size="sm">⚠️ Needs Manual Review</Badge>}
                </div>
              </div>

              {/* Question Text */}
              <div>
                <p className="text-sm sm:text-base font-bold text-gray-950 leading-relaxed whitespace-pre-line">{q.questionText}</p>
              </div>

              {/* Candidate Answer Display */}
              <div className="bg-[#F8FBFC] p-5 rounded-2xl border border-gray-100 space-y-2">
                <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Candidate Submitted Answer:</span>
                {resp?.answer ? (
                  q.category === 'mysql_practical' ? (
                    <pre className="p-4 bg-gray-950 text-teal-300 rounded-xl font-mono text-xs overflow-x-auto whitespace-pre-wrap">
                      {resp.answer}
                    </pre>
                  ) : q.category === 'excel_formula' ? (
                    <div className="p-3 bg-white border border-gray-200 rounded-xl font-mono text-xs font-bold text-gray-900 flex items-center gap-2 shadow-2xs">
                      <FunctionSquare className="w-4 h-4 text-[#089C9A]" />
                      <span>{resp.answer}</span>
                    </div>
                  ) : (
                    <p className="text-xs sm:text-sm text-gray-900 font-medium whitespace-pre-wrap">{resp.answer}</p>
                  )
                ) : (
                  <p className="text-xs sm:text-sm text-gray-400 italic">No answer submitted by candidate.</p>
                )}

                {parsedOutput?.gradeNote && (
                  <p className="text-xs text-gray-600 font-medium">Auto-check: {parsedOutput.gradeNote}</p>
                )}

                {/* SQL Query execution output details */}
                {parsedOutput && q.category === 'mysql_practical' && (
                  <div className="mt-3 pt-3 border-t border-gray-200/60">
                    <span className="text-[10px] font-mono text-gray-400 uppercase">Query Execution Output:</span>
                    {parsedOutput.success ? (
                      <p className="text-xs text-emerald-700 font-mono font-medium mt-0.5">
                        ✓ {parsedOutput.message || `${parsedOutput.rows?.length || 0} row(s) returned`}
                      </p>
                    ) : (
                      <p className="text-xs text-rose-700 font-mono font-medium mt-0.5">
                        ✗ Execution Error: {parsedOutput.error}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Expected Answer / Reference Criteria */}
              <div className="p-4 bg-blue-50/40 rounded-2xl border border-blue-100/70 text-xs sm:text-sm space-y-1.5">
                <span className="font-bold text-blue-950">Expected Answer / Solution Reference:</span>
                {q.correctAnswer && <p className="text-blue-900 font-medium leading-relaxed whitespace-pre-line">{q.correctAnswer}</p>}
                {q.acceptableFormulas && (
                  <div className="text-blue-900 font-mono text-xs">
                    Acceptable Formulas: {q.acceptableFormulas}
                  </div>
                )}
                {q.expectedResultSet && (
                  <div className="text-blue-900 font-mono text-xs">
                    Expected Result Set: {q.expectedResultSet}
                  </div>
                )}
                {q.explanation && <p className="text-gray-500 text-xs mt-1 whitespace-pre-line">Note: {q.explanation}</p>}
              </div>

              {/* Manual Grading Form (For Subjective Answers or Admin Overrides) */}
              {resp && (
                <div className="p-5 bg-[#F8FBFC] rounded-2xl border border-gray-100 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="w-full sm:w-56">
                      <Select
                        label="Manual Grade Evaluation"
                        value={currentGrade?.manualScore || ''}
                        onChange={(e) =>
                          setGrades({
                            ...grades,
                            [resp.id]: { ...currentGrade!, manualScore: e.target.value },
                          })
                        }
                        options={[
                          { label: 'Auto-Grade Default', value: '' },
                          { label: 'Pass (Full Marks)', value: 'pass' },
                          { label: 'Partial (Half Marks)', value: 'partial' },
                          { label: 'Fail (0 Marks)', value: 'fail' },
                        ]}
                      />
                    </div>

                    <div className="flex-1">
                      <label className="block text-xs font-bold text-gray-800 mb-1.5 tracking-tight">
                        Interviewer Notes / Subjective Feedback:
                      </label>
                      <input
                        type="text"
                        value={currentGrade?.manualNotes || ''}
                        onChange={(e) =>
                          setGrades({
                            ...grades,
                            [resp.id]: { ...currentGrade!, manualNotes: e.target.value },
                          })
                        }
                        placeholder="e.g. Candidate demonstrated good query intuition but missed indexing..."
                        className="w-full min-h-[46px] px-4 py-2.5 text-xs sm:text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#12C9C0] focus:ring-4 focus:ring-[#12C9C0]/15"
                      />
                    </div>

                    <div className="pt-2 sm:pt-6">
                      <Button
                        size="md"
                        onClick={() => handleSaveGrade(resp.id)}
                        isLoading={savingId === resp.id}
                        className="w-full sm:w-auto"
                        icon={<Save className="w-4 h-4" />}
                      >
                        {saveSuccessId === resp.id ? 'Saved!' : 'Save Grade'}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
