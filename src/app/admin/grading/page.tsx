'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import { getCategory } from '@/config/categories';
import { CheckCircle2, ArrowRight, Save, User, FileText } from 'lucide-react';

/** Reason the auto-checker gave for sending this answer to a person */
function autoCheckNote(queryOutput?: string | null): string | null {
  try {
    return queryOutput ? JSON.parse(queryOutput).gradeNote || null : null;
  } catch {
    return null;
  }
}

export default function ManualGradingQueuePage() {
  const [pendingItems, setPendingItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [grades, setGrades] = useState<Record<string, { manualScore: string; manualNotes: string }>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const fetchQueue = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/grading');
      const data = await res.json();
      if (data.success) {
        setPendingItems(data.pendingResponses);
        const initial: Record<string, { manualScore: string; manualNotes: string }> = {};
        data.pendingResponses.forEach((item: any) => {
          initial[item.id] = {
            manualScore: '',
            manualNotes: '',
          };
        });
        setGrades(initial);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, []);

  const handleGradeSubmit = async (responseId: string) => {
    setSubmittingId(responseId);
    try {
      const current = grades[responseId] || { manualScore: '', manualNotes: '' };
      const res = await fetch('/api/grading', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          responseId,
          manualScore: current.manualScore,
          manualNotes: current.manualNotes,
        }),
      });

      if (res.ok) {
        setPendingItems((prev) => prev.filter((i) => i.id !== responseId));
      } else {
        const data = await res.json().catch(() => ({}));
        alert(data.error || 'Could not save the grade. Please try again.');
      }
    } catch {
      alert('Could not save the grade. Check your internet and try again.');
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">
            Manual Grading Queue
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 font-normal mt-1">
            Review and grade open-ended theory responses and candidate questions requiring human evaluation.
          </p>
        </div>
        <Badge variant={pendingItems.length > 0 ? 'amber' : 'green'} size="md">
          {pendingItems.length} Pending Review
        </Badge>
      </div>

      {loading ? (
        <div className="p-16 text-center text-sm text-gray-400 bg-white rounded-3xl border border-gray-100/90 shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
          <div className="animate-spin w-6 h-6 border-2 border-[#12C9C0] border-t-transparent rounded-full mx-auto mb-3" />
          Loading grading queue...
        </div>
      ) : pendingItems.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-100/90 shadow-[0_4px_24px_rgba(0,0,0,0.02)] p-12 text-center">
          <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-gray-950">All Caught Up!</h3>
          <p className="text-xs sm:text-sm text-gray-400 mt-1 mb-6 max-w-sm mx-auto">
            There are currently no candidate responses waiting for manual grading.
          </p>
          <Link href="/admin/results">
            <Button variant="outline" size="sm" icon={<FileText className="w-4 h-4" />}>
              View Completed Assessments
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {pendingItems.map((item) => {
            const currentGrade = grades[item.id] || { manualScore: '', manualNotes: '' };

            return (
              <div key={item.id} className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100/90 shadow-[0_2px_18px_rgba(0,0,0,0.03)] p-4 sm:p-7 space-y-4 sm:space-y-5">
                {/* Candidate & Question Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-3 sm:pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#081B3A] rounded-full text-white font-bold flex items-center justify-center text-sm shadow-xs shrink-0">
                      <User className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-gray-900 truncate">{item.session?.candidateName}</p>
                      <p className="text-xs text-gray-400 font-medium truncate">
                        {item.session?.roleAppliedFor} • {item.session?.testTemplate?.name}
                      </p>
                    </div>
                  </div>

                  <Link href={`/admin/candidates/${item.sessionId}`} className="self-end sm:self-auto">
                    <Button variant="ghost" size="sm" icon={<ArrowRight className="w-3.5 h-3.5" />}>
                      View Candidate
                    </Button>
                  </Link>
                </div>

                {/* Question Prompt */}
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant={getCategory(item.question.category).badge} size="sm">
                      {getCategory(item.question.category).label}
                    </Badge>
                    <span className="text-xs text-gray-400 capitalize font-medium">• {item.question.difficulty}</span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-gray-950 leading-relaxed whitespace-pre-line">
                    {item.question.questionText}
                  </h3>
                </div>

                {/* Candidate Answer */}
                <div className="bg-[#F8FBFC] p-5 rounded-2xl border border-gray-100 space-y-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    Candidate&apos;s Answer:
                  </span>
                  <p className="text-xs sm:text-sm font-medium text-gray-900 whitespace-pre-wrap leading-relaxed">
                    {item.answer || '(Empty answer submitted)'}
                  </p>
                  {autoCheckNote(item.queryOutput) && (
                    <p className="text-xs text-amber-800 font-medium pt-1">Why it needs you: {autoCheckNote(item.queryOutput)}</p>
                  )}
                </div>

                {/* Expected / Reference Criteria */}
                {(item.question.correctAnswer || item.question.explanation || item.question.acceptableFormulas) && (
                  <div className="p-4 bg-blue-50/50 rounded-2xl border border-blue-100 text-xs sm:text-sm space-y-1.5">
                    <span className="font-bold text-blue-950">Reference / Model Answer:</span>
                    {item.question.correctAnswer && (
                      <p className="text-blue-900 font-medium leading-relaxed whitespace-pre-line">{item.question.correctAnswer}</p>
                    )}
                    {item.question.acceptableFormulas && (
                      <p className="text-blue-900 font-mono text-xs">Accepted formulas: {item.question.acceptableFormulas}</p>
                    )}
                    {item.question.expectedResultSet && (
                      <p className="text-blue-900 font-mono text-xs break-words">Expected rows: {item.question.expectedResultSet}</p>
                    )}
                    {item.question.explanation && (
                      <p className="text-gray-600 text-xs mt-1 whitespace-pre-line">{item.question.explanation}</p>
                    )}
                  </div>
                )}

                {/* Grading Controls */}
                <div className="p-5 bg-[#F8FBFC] rounded-2xl border border-gray-100 flex flex-col md:flex-row items-end gap-4">
                  <div className="w-full md:w-56">
                    <Select
                      label="Select Evaluation"
                      value={currentGrade.manualScore}
                      onChange={(e) =>
                        setGrades({
                          ...grades,
                          [item.id]: { ...currentGrade, manualScore: e.target.value },
                        })
                      }
                      placeholder="Choose a grade..."
                      options={[
                        { label: 'Pass (Full Marks)', value: 'pass' },
                        { label: 'Partial (Half Marks)', value: 'partial' },
                        { label: 'Fail (0 Marks)', value: 'fail' },
                      ]}
                    />
                  </div>

                  <div className="w-full flex-1">
                    <label className="block text-xs font-bold text-gray-800 mb-1.5 tracking-tight">
                      Interviewer Evaluation Notes:
                    </label>
                    <input
                      type="text"
                      value={currentGrade.manualNotes}
                      onChange={(e) =>
                        setGrades({
                          ...grades,
                          [item.id]: { ...currentGrade, manualNotes: e.target.value },
                        })
                      }
                      placeholder="Optional notes regarding the candidate's understanding..."
                      className="w-full min-h-[46px] px-4 py-2.5 text-xs sm:text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#12C9C0] focus:ring-4 focus:ring-[#12C9C0]/15"
                    />
                  </div>

                  <Button
                    size="md"
                    onClick={() => handleGradeSubmit(item.id)}
                    isLoading={submittingId === item.id}
                    disabled={!currentGrade.manualScore}
                    className="w-full lg:w-auto"
                    icon={<Save className="w-4 h-4" />}
                  >
                    Submit Grade
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
