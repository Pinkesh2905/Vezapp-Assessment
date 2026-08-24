'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { TestHeader } from '@/components/layout/TestHeader';
import { Timer } from '@/components/test/Timer';
import { ProgressBar } from '@/components/test/ProgressBar';
import { McqQuestion } from '@/components/test/McqQuestion';
import { ShortAnswerQuestion } from '@/components/test/ShortAnswerQuestion';
import { SqlEditor } from '@/components/test/SqlEditor';
import { ExcelGrid } from '@/components/test/ExcelGrid';
import { FormulaInput } from '@/components/test/FormulaInput';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Card } from '@/components/ui/Card';
import { ChevronLeft, ChevronRight, CheckCircle, AlertTriangle } from 'lucide-react';

export default function TakeTestPage({
  params,
}: {
  params: Promise<{ accessCode: string }>;
}) {
  const { accessCode } = React.use(params);
  const router = useRouter();
  const [session, setSession] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [queryOutputs, setQueryOutputs] = useState<Record<string, any>>({});
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [showSubmitModal, setShowSubmitModal] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch Session Data
  useEffect(() => {
    fetch(`/api/test/${accessCode}`)
      .then((res) => res.json())
      .then((data) => {
        if (!data.success) {
          setError(data.error || 'Failed to load test session');
        } else {
          setSession(data.session);
          if (data.session.isLocked || data.session.status === 'completed') {
            router.push(`/test/${accessCode}/submitted`);
            return;
          }

          if (data.session.status === 'not_started') {
            fetch(`/api/test/${accessCode}/start`, { method: 'POST' }).catch(() => {});
          }

          const qList = data.session.testTemplate?.testQuestions.map((tq: any) => tq.question) || [];
          setQuestions(qList);

          // Populate existing answers
          const answerMap: Record<string, string> = {};
          const outputMap: Record<string, any> = {};
          data.session.responses.forEach((resp: any) => {
            if (resp.answer) answerMap[resp.questionId] = resp.answer;
            if (resp.queryOutput) {
              try {
                outputMap[resp.questionId] = JSON.parse(resp.queryOutput);
              } catch {
                // ignore
              }
            }
          });
          setAnswers(answerMap);
          setQueryOutputs(outputMap);
        }
      })
      .catch(() => setError('Network error fetching test session'))
      .finally(() => setLoading(false));
  }, [accessCode, router]);

  // Anti-Cheat: Visibility Change Listener (Tab Switch Tracking)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        fetch(`/api/test/${accessCode}/tab-switch`, { method: 'POST' }).catch(() => {});
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [accessCode]);

  // Soft Copy Protection
  useEffect(() => {
    const preventCopy = (e: Event) => e.preventDefault();
    document.addEventListener('contextmenu', preventCopy);
    return () => document.removeEventListener('contextmenu', preventCopy);
  }, []);

  const saveCurrentAnswer = async (qId: string, ansValue: string, outputVal?: any) => {
    try {
      await fetch(`/api/test/${accessCode}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: qId,
          answer: ansValue,
          queryOutput: outputVal,
        }),
      });
    } catch {
      // silent retry on next nav
    }
  };

  const handleAnswerChange = (val: string, outputVal?: any) => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: val }));
    if (outputVal) {
      setQueryOutputs((prev) => ({ ...prev, [currentQuestion.id]: outputVal }));
    }
    saveCurrentAnswer(currentQuestion.id, val, outputVal);
  };

  const handlePrev = () => {
    if (currentIndex > 0) setCurrentIndex(currentIndex - 1);
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) setCurrentIndex(currentIndex + 1);
  };

  const handleSubmitFinal = async () => {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/test/${accessCode}/submit`, {
        method: 'POST',
      });
      const data = await res.json();
      if (data.success) {
        router.push(`/test/${accessCode}/submitted`);
      } else {
        alert(data.error || 'Failed to submit test');
        setSubmitting(false);
      }
    } catch {
      alert('Error submitting test. Please try again.');
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <p className="text-xs text-gray-500">Loading question paper...</p>
      </div>
    );
  }

  if (error || questions.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full !p-6 text-center">
          <h2 className="text-base font-bold text-gray-900 mb-2">Error</h2>
          <p className="text-xs text-gray-600">{error || 'No questions found in this assessment.'}</p>
        </Card>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).filter((k) => answers[k] && answers[k].trim() !== '').length;

  const getSectionTitle = (category: string) => {
    switch (category) {
      case 'mysql_theory':
        return 'Section 1: MySQL Theory & Concepts';
      case 'mysql_practical':
        return 'Section 2: MySQL Query Writing (Practical Sandbox)';
      case 'excel_formula':
        return 'Section 3: Excel Formulas & Logic';
      case 'powerbi_looker':
        return 'Section 4: Power BI / Looker Studio Concepts';
      default:
        return 'Assessment';
    }
  };

  // Render question UI component
  const renderQuestionBody = () => {
    if (!currentQuestion) return null;
    const currentAns = answers[currentQuestion.id] || '';

    if (currentQuestion.questionType === 'mcq') {
      let opts: string[] = [];
      try {
        opts = typeof currentQuestion.options === 'string' ? JSON.parse(currentQuestion.options) : currentQuestion.options;
      } catch {
        opts = ['Option 1', 'Option 2', 'Option 3', 'Option 4'];
      }
      return (
        <McqQuestion
          questionText={currentQuestion.questionText}
          options={opts}
          selectedAnswer={currentAns}
          onSelectAnswer={(val) => handleAnswerChange(val)}
        />
      );
    }

    if (currentQuestion.questionType === 'short_answer') {
      return (
        <ShortAnswerQuestion
          questionText={currentQuestion.questionText}
          answer={currentAns}
          onAnswerChange={(val) => handleAnswerChange(val)}
        />
      );
    }

    // Phase 6: CodeMirror 6 SQL Practical Editor with Ephemeral Sandbox
    if (currentQuestion.category === 'mysql_practical') {
      return (
        <SqlEditor
          key={currentQuestion.id}
          questionId={currentQuestion.id}
          accessCode={accessCode}
          questionText={currentQuestion.questionText}
          schemaReference={currentQuestion.schemaReference}
          initialQuery={currentAns}
          initialOutput={queryOutputs[currentQuestion.id] || null}
          onQueryChange={(qVal, outVal) => handleAnswerChange(qVal, outVal)}
        />
      );
    }

    if (currentQuestion.category === 'excel_formula') {
      let gridData = null;
      if (currentQuestion.sampleGridData) {
        try {
          gridData = typeof currentQuestion.sampleGridData === 'string'
            ? JSON.parse(currentQuestion.sampleGridData)
            : currentQuestion.sampleGridData;
        } catch {
          // ignore
        }
      }

      return (
        <div className="space-y-5">
          <h2 className="text-base font-semibold text-gray-900 leading-relaxed select-none">
            {currentQuestion.questionText}
          </h2>

          {gridData && <ExcelGrid data={gridData} />}

          <FormulaInput
            value={currentAns}
            onChange={(val) => handleAnswerChange(val)}
          />
        </div>
      );
    }

    return null;
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col select-none">
      {/* Distraction-Free Header */}
      <TestHeader
        testTitle={session.testTemplate?.name}
        candidateName={session.candidateName}
        timerComponent={
          <Timer
            timeLimitMinutes={session.testTemplate?.timeLimitMinutes || 60}
            startedAt={session.startedAt}
            onTimeExpired={handleSubmitFinal}
          />
        }
      />

      {/* Main Container */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 md:p-6 pb-28">
        <Card className="!p-6 space-y-6 shadow-xs">
          {/* Section Header */}
          <div className="border-b border-gray-100 pb-4 flex items-center justify-between">
            <h2 className="text-xs font-bold text-gray-700 uppercase tracking-wide">
              {getSectionTitle(currentQuestion.category)}
            </h2>
            <span className="text-[11px] text-gray-500 font-medium">
              Difficulty: <strong className="capitalize text-gray-800">{currentQuestion.difficulty}</strong>
            </span>
          </div>

          {/* Progress Bar */}
          <ProgressBar
            current={currentIndex + 1}
            total={questions.length}
            categoryName={currentQuestion.category.replace('_', ' ').toUpperCase()}
          />

          {/* Question Body */}
          <div className="pt-2">{renderQuestionBody()}</div>
        </Card>
      </main>

      {/* Sticky Bottom Action Bar */}
      <footer className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 px-6 py-3.5 z-30 shadow-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Button
            variant="outline"
            size="md"
            onClick={handlePrev}
            disabled={currentIndex === 0}
            icon={<ChevronLeft className="w-4 h-4" />}
          >
            Previous
          </Button>

          <div className="text-xs text-gray-500 font-medium hidden sm:block">
            Answered: <strong className="text-gray-900">{answeredCount}</strong> / {questions.length}
          </div>

          <div className="flex items-center gap-3">
            {currentIndex < questions.length - 1 ? (
              <Button
                variant="primary"
                size="md"
                onClick={handleNext}
                icon={<ChevronRight className="w-4 h-4" />}
              >
                Next Question
              </Button>
            ) : (
              <Button
                variant="primary"
                size="md"
                onClick={() => setShowSubmitModal(true)}
                icon={<CheckCircle className="w-4 h-4" />}
              >
                Submit Test
              </Button>
            )}
          </div>
        </div>
      </footer>

      {/* Submit Confirmation Modal */}
      <Modal
        isOpen={showSubmitModal}
        onClose={() => setShowSubmitModal(false)}
        title="Confirm Test Submission"
        footer={
          <>
            <Button variant="outline" onClick={() => setShowSubmitModal(false)}>
              Back to Test
            </Button>
            <Button variant="primary" onClick={handleSubmitFinal} isLoading={submitting}>
              Confirm & Submit Now
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-gray-700 leading-relaxed">
            You have answered <strong className="text-gray-900">{answeredCount}</strong> out of{' '}
            <strong className="text-gray-900">{questions.length}</strong> questions.
          </p>
          {answeredCount < questions.length && (
            <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-md flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                You have {questions.length - answeredCount} unanswered question(s). You will not be able to change your answers after submitting.
              </span>
            </div>
          )}
          <p className="text-[11px] text-gray-500">
            Are you sure you want to finalize your submission?
          </p>
        </div>
      </Modal>
    </div>
  );
}
