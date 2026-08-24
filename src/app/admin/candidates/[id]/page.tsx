'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { 
  ArrowLeft, 
  Printer, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  Save, 
  Code, 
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
      <div className="p-12 text-center text-sm text-gray-500 bg-white rounded-lg border border-gray-200">
        Loading candidate report...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="p-8 text-center text-sm text-gray-500 bg-white rounded-lg border border-gray-200">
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

  const overallPercentage = totalQuestions > 0 ? Math.round((passedCount / totalQuestions) * 100) : 0;

  // Time taken
  let timeTakenMinutes = 0;
  if (session.startedAt && session.submittedAt) {
    const diffMs = new Date(session.submittedAt).getTime() - new Date(session.startedAt).getTime();
    timeTakenMinutes = Math.max(1, Math.round(diffMs / (1000 * 60)));
  }

  const getQuestionSectionBadge = (cat: string) => {
    switch (cat) {
      case 'mysql_theory':
        return <Badge variant="blue" size="sm">MySQL Theory</Badge>;
      case 'mysql_practical':
        return <Badge variant="teal" size="sm">MySQL Practical</Badge>;
      case 'excel_formula':
        return <Badge variant="amber" size="sm">Excel Formula</Badge>;
      case 'powerbi_looker':
        return <Badge variant="purple" size="sm">Power BI / Looker</Badge>;
      default:
        return <Badge variant="gray" size="sm">{cat}</Badge>;
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Navigation Top Bar */}
      <div className="flex items-center justify-between">
        <Link href="/admin/results">
          <Button variant="ghost" size="sm" icon={<ArrowLeft className="w-4 h-4" />}>
            Back to Results Dashboard
          </Button>
        </Link>
        <Link href={`/admin/candidates/${session.id}/print`} target="_blank">
          <Button variant="outline" size="sm" icon={<Printer className="w-4 h-4" />}>
            Print / Export PDF Report
          </Button>
        </Link>
      </div>

      {/* Candidate Overview Header Card */}
      <Card className="!p-6 bg-white shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-gray-100 pb-6">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F9688]">Candidate Evaluation Report</span>
            <h1 className="text-xl font-bold text-gray-900 mt-1">{session.candidateName}</h1>
            <p className="text-xs text-gray-500 mt-0.5">
              {session.candidateEmail || 'No email provided'} • Role: <strong>{session.roleAppliedFor || 'Data Analyst'}</strong>
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <span className="text-[11px] text-gray-500 font-medium">Overall Score</span>
              <p className="text-2xl font-bold text-gray-900 font-mono">
                {overallPercentage}%{' '}
                <span className="text-xs text-gray-500 font-normal">({passedCount}/{totalQuestions})</span>
              </p>
            </div>

            <div className="h-10 w-px bg-gray-200 hidden sm:block" />

            <div className="text-right">
              <span className="text-[11px] text-gray-500 font-medium">Time Taken</span>
              <p className="text-sm font-bold text-gray-800 flex items-center justify-end gap-1 font-mono mt-1">
                <Clock className="w-4 h-4 text-gray-400" />
                {timeTakenMinutes > 0 ? `${timeTakenMinutes} mins` : '--'}
              </p>
            </div>
          </div>
        </div>

        {/* Assessment Details & Anti-cheat audit */}
        <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <span className="text-gray-500">Test Template:</span>
            <p className="font-semibold text-gray-900 mt-0.5">{session.testTemplate?.name}</p>
          </div>

          <div>
            <span className="text-gray-500">Completion Status:</span>
            <p className="font-semibold text-gray-900 mt-0.5 capitalize flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {session.status.replace('_', ' ')}
            </p>
          </div>

          <div>
            <span className="text-gray-500">Anti-Cheat Audit Flags:</span>
            <p className="font-semibold text-gray-900 mt-0.5">
              {session.tabSwitchCount > 0 ? (
                <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 font-bold">
                  ⚠️ {session.tabSwitchCount} tab switch(es) detected
                </span>
              ) : (
                <span className="text-emerald-700">Clean session (0 tab switches)</span>
              )}
            </p>
          </div>
        </div>
      </Card>

      {/* Section by section question responses */}
      <div className="space-y-6">
        <h2 className="text-base font-bold text-gray-900">Question by Question Response Breakdown</h2>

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
            <Card key={q.id} className="!p-5 space-y-4 bg-white border border-gray-200">
              {/* Question Header */}
              <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-gray-500 font-mono">Q{idx + 1}.</span>
                  {getQuestionSectionBadge(q.category)}
                  <span className="text-[11px] text-gray-500 capitalize">• {q.difficulty}</span>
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
                <p className="text-sm font-semibold text-gray-900 leading-relaxed">{q.questionText}</p>
              </div>

              {/* Candidate Answer Display */}
              <div className="bg-gray-50 p-4 rounded-md border border-gray-200 space-y-2">
                <span className="text-[11px] font-bold text-gray-600 uppercase tracking-wide">Candidate Submitted Answer:</span>
                {resp?.answer ? (
                  q.category === 'mysql_practical' ? (
                    <pre className="p-3 bg-gray-950 text-teal-300 rounded font-mono text-xs overflow-x-auto whitespace-pre-wrap">
                      {resp.answer}
                    </pre>
                  ) : q.category === 'excel_formula' ? (
                    <div className="p-2.5 bg-white border border-gray-300 rounded font-mono text-xs font-bold text-gray-900 flex items-center gap-2">
                      <FunctionSquare className="w-4 h-4 text-[#0F9688]" />
                      <span>{resp.answer}</span>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-900 font-medium whitespace-pre-wrap">{resp.answer}</p>
                  )
                ) : (
                  <p className="text-xs text-gray-400 italic">No answer submitted by candidate.</p>
                )}

                {/* SQL Query execution output details */}
                {parsedOutput && q.category === 'mysql_practical' && (
                  <div className="mt-2 pt-2 border-t border-gray-200">
                    <span className="text-[10px] font-mono text-gray-500">Query Execution Output:</span>
                    {parsedOutput.success ? (
                      <p className="text-[11px] text-emerald-700 font-mono mt-0.5">
                        ✓ {parsedOutput.message || `${parsedOutput.rows?.length || 0} row(s) returned`}
                      </p>
                    ) : (
                      <p className="text-[11px] text-rose-700 font-mono mt-0.5">
                        ✗ Execution Error: {parsedOutput.error}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Expected Answer / Reference Criteria */}
              <div className="p-3 bg-blue-50/50 rounded-md border border-blue-100 text-xs space-y-1">
                <span className="font-bold text-blue-900">Expected Answer / Solution Reference:</span>
                {q.correctAnswer && <p className="text-blue-800 font-medium">{q.correctAnswer}</p>}
                {q.acceptableFormulas && (
                  <div className="text-blue-800 font-mono text-[11px]">
                    Acceptable Formulas: {q.acceptableFormulas}
                  </div>
                )}
                {q.expectedResultSet && (
                  <div className="text-blue-800 font-mono text-[11px]">
                    Expected Result Set: {q.expectedResultSet}
                  </div>
                )}
                {q.explanation && <p className="text-gray-500 text-[11px] mt-1 italic">Note: {q.explanation}</p>}
              </div>

              {/* Manual Grading Form (For Subjective Answers or Admin Overrides) */}
              {resp && (
                <div className="p-4 bg-gray-50 rounded-md border border-gray-200 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="w-full sm:w-48">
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
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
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
                        className="w-full px-3 py-1.5 text-xs bg-white border border-gray-300 rounded-md focus:ring-1 focus:ring-[#18E6D2]"
                      />
                    </div>

                    <div className="pt-4 sm:pt-0">
                      <Button
                        size="sm"
                        onClick={() => handleSaveGrade(resp.id)}
                        isLoading={savingId === resp.id}
                        icon={<Save className="w-3.5 h-3.5" />}
                      >
                        {saveSuccessId === resp.id ? 'Saved!' : 'Save Grade'}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
