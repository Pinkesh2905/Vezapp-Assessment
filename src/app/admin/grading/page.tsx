'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import { CheckCircle2, ClipboardCheck, ArrowRight, Save, User, FileText } from 'lucide-react';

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
            manualScore: 'pass',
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
      const current = grades[responseId] || { manualScore: 'pass', manualNotes: '' };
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
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Manual Grading Queue</h1>
          <p className="text-xs text-gray-500 mt-1">
            Review and grade open-ended theory responses and candidate questions requiring human evaluation.
          </p>
        </div>
        <Badge variant={pendingItems.length > 0 ? 'amber' : 'green'} size="md">
          {pendingItems.length} Pending Review
        </Badge>
      </div>

      {loading ? (
        <div className="p-12 text-center text-sm text-gray-500 bg-white rounded-lg border border-gray-200">
          Loading grading queue...
        </div>
      ) : pendingItems.length === 0 ? (
        <Card className="!p-12 text-center bg-white">
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-gray-900">All Caught Up!</h3>
          <p className="text-xs text-gray-500 mt-1 mb-6">
            There are currently no candidate responses waiting for manual grading.
          </p>
          <Link href="/admin/results">
            <Button variant="outline" size="sm" icon={<FileText className="w-4 h-4" />}>
              View Completed Assessments
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-6">
          {pendingItems.map((item) => {
            const currentGrade = grades[item.id] || { manualScore: 'pass', manualNotes: '' };

            return (
              <Card key={item.id} className="!p-6 space-y-4 bg-white border border-gray-200 shadow-xs">
                {/* Candidate & Question Header */}
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-gray-100 rounded-full text-gray-600">
                      <User className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-gray-900">{item.session?.candidateName}</p>
                      <p className="text-[11px] text-gray-500">
                        {item.session?.roleAppliedFor} • {item.session?.testTemplate?.name}
                      </p>
                    </div>
                  </div>

                  <Link href={`/admin/candidates/${item.sessionId}`}>
                    <Button variant="ghost" size="sm" icon={<ArrowRight className="w-3.5 h-3.5" />}>
                      View Full Candidate Profile
                    </Button>
                  </Link>
                </div>

                {/* Question Prompt */}
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <Badge variant="purple" size="sm">
                      {item.question.category.replace('_', ' ').toUpperCase()}
                    </Badge>
                    <span className="text-[11px] text-gray-400 capitalize">• {item.question.difficulty}</span>
                  </div>
                  <h3 className="text-sm font-bold text-gray-900 leading-relaxed">
                    {item.question.questionText}
                  </h3>
                </div>

                {/* Candidate Answer */}
                <div className="bg-gray-50 p-4 rounded-md border border-gray-200 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                    Candidate&apos;s Answer:
                  </span>
                  <p className="text-xs font-medium text-gray-900 whitespace-pre-wrap leading-relaxed">
                    {item.answer || '(Empty answer submitted)'}
                  </p>
                </div>

                {/* Expected / Reference Criteria */}
                {item.question.correctAnswer && (
                  <div className="p-3 bg-blue-50/60 rounded-md border border-blue-100 text-xs space-y-1">
                    <span className="font-bold text-blue-900">Reference / Model Answer:</span>
                    <p className="text-blue-800 font-medium leading-relaxed">{item.question.correctAnswer}</p>
                    {item.question.explanation && (
                      <p className="text-gray-500 text-[11px] mt-1 italic">{item.question.explanation}</p>
                    )}
                  </div>
                )}

                {/* Grading Controls */}
                <div className="p-4 bg-gray-50/80 rounded-md border border-gray-200 flex flex-col sm:flex-row items-end gap-3">
                  <div className="w-full sm:w-44">
                    <Select
                      label="Select Evaluation"
                      value={currentGrade.manualScore}
                      onChange={(e) =>
                        setGrades({
                          ...grades,
                          [item.id]: { ...currentGrade, manualScore: e.target.value },
                        })
                      }
                      options={[
                        { label: 'Pass (Full Marks)', value: 'pass' },
                        { label: 'Partial (Half Marks)', value: 'partial' },
                        { label: 'Fail (0 Marks)', value: 'fail' },
                      ]}
                    />
                  </div>

                  <div className="w-full flex-1">
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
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
                      className="w-full px-3 py-1.5 text-xs bg-white border border-gray-300 rounded-md focus:ring-1 focus:ring-[#18E6D2]"
                    />
                  </div>

                  <Button
                    size="md"
                    onClick={() => handleGradeSubmit(item.id)}
                    isLoading={submittingId === item.id}
                    icon={<Save className="w-4 h-4" />}
                  >
                    Submit Grade
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
