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
import { BrandBackground } from '@/components/ui/BrandBackground';
import { 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle, 
  AlertTriangle, 
  Maximize, 
  ShieldAlert 
} from 'lucide-react';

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

  // Fullscreen state tracking
  const [isFullscreen, setIsFullscreen] = useState<boolean>(true);
  const [showFullscreenOverlay, setShowFullscreenOverlay] = useState<boolean>(false);
  const hasInitializedFullscreenRef = useRef(false);
  const mainScrollRef = useRef<HTMLDivElement>(null);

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

  // Fullscreen Detection & Anti-Cheat Monitor
  useEffect(() => {
    const checkFullscreen = () => {
      const fsElement =
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement;

      const inFullscreen = Boolean(fsElement);
      setIsFullscreen(inFullscreen);

      if (hasInitializedFullscreenRef.current) {
        if (!inFullscreen) {
          setShowFullscreenOverlay(true);
          // Log tab switch / fullscreen exit violation
          fetch(`/api/test/${accessCode}/tab-switch`, { method: 'POST' }).catch(() => {});
        } else {
          setShowFullscreenOverlay(false);
        }
      } else {
        // Mark as initialized after first tick
        hasInitializedFullscreenRef.current = true;
        if (!inFullscreen) {
          setShowFullscreenOverlay(true);
        }
      }
    };

    document.addEventListener('fullscreenchange', checkFullscreen);
    document.addEventListener('webkitfullscreenchange', checkFullscreen);
    document.addEventListener('mozfullscreenchange', checkFullscreen);
    document.addEventListener('MSFullscreenChange', checkFullscreen);

    // Initial check
    checkFullscreen();

    return () => {
      document.removeEventListener('fullscreenchange', checkFullscreen);
      document.removeEventListener('webkitfullscreenchange', checkFullscreen);
      document.removeEventListener('mozfullscreenchange', checkFullscreen);
      document.removeEventListener('MSFullscreenChange', checkFullscreen);
    };
  }, [accessCode]);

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

  const requestFullscreenMode = async () => {
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else if ((document.documentElement as any).webkitRequestFullscreen) {
        await (document.documentElement as any).webkitRequestFullscreen();
      } else if ((document.documentElement as any).msRequestFullscreen) {
        await (document.documentElement as any).msRequestFullscreen();
      }
      setShowFullscreenOverlay(false);
      setIsFullscreen(true);
    } catch (err) {
      console.warn('Unable to enter fullscreen:', err);
    }
  };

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
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
      mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmitFinal = async () => {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/test/${accessCode}/submit`, {
        method: 'POST',
      });
      const data = await res.json();
      if (data.success) {
        // Exit fullscreen on finish if supported
        try {
          if (document.exitFullscreen) await document.exitFullscreen();
        } catch {
          // ignore
        }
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
      <div className="h-screen w-screen bg-[#F8FBFC] flex items-center justify-center p-4">
        <div className="text-center text-sm text-gray-400">
          <div className="animate-spin w-7 h-7 border-3 border-[#12C9C0] border-t-transparent rounded-full mx-auto mb-3" />
          Loading question paper...
        </div>
      </div>
    );
  }

  if (error || questions.length === 0) {
    return (
      <div className="h-screen w-screen bg-[#F8FBFC] flex items-center justify-center p-4">
        <div className="max-w-md w-full p-8 text-center bg-white rounded-3xl border border-gray-100 shadow-[0_12px_36px_rgba(13,35,63,0.08)]">
          <h2 className="text-lg font-bold text-gray-900 mb-2">Assessment Error</h2>
          <p className="text-xs sm:text-sm text-gray-500">{error || 'No questions found in this assessment.'}</p>
        </div>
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

    // SQL Practical Editor with Ephemeral Sandbox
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
    <div className="h-screen w-screen overflow-hidden flex flex-col select-none relative">
      <BrandBackground showWatermark={true} />

      {/* 1. Header (Fixed Height, Shrink 0) */}
      <div className="shrink-0 z-40">
        <TestHeader
          testTitle={session.testTemplate?.name}
          candidateName={session.candidateName}
          isFullscreen={isFullscreen}
          onRequestFullscreen={requestFullscreenMode}
          timerComponent={
            <Timer
              timeLimitMinutes={session.testTemplate?.timeLimitMinutes || 60}
              startedAt={session.startedAt}
              onTimeExpired={handleSubmitFinal}
            />
          }
        />
      </div>

      {/* 2. Scrollable Middle Area (Flex 1, Independent Scroll) */}
      <main
        ref={mainScrollRef}
        className="flex-1 overflow-y-auto w-full px-4 py-6 md:px-8 overscroll-contain"
      >
        <div className="max-w-4xl mx-auto space-y-6 pb-16">
          <div className="bg-white rounded-3xl border border-gray-100/90 shadow-[0_2px_18px_rgba(0,0,0,0.03)] p-6 sm:p-8 space-y-6">
            {/* Section Header */}
            <div className="border-b border-gray-100 pb-4 flex items-center justify-between">
              <h2 className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                {getSectionTitle(currentQuestion.category)}
              </h2>
              <span className="text-xs text-gray-400 font-medium">
                Difficulty: <strong className="capitalize text-gray-800 font-bold">{currentQuestion.difficulty}</strong>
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
          </div>
        </div>
      </main>

      {/* 3. Action Bar (Fixed at Bottom, Shrink 0, Never Overlaps Content) */}
      <footer className="shrink-0 bg-white/95 backdrop-blur-md border-t border-gray-100 px-6 py-4 z-30 shadow-[0_-4px_20px_rgba(0,0,0,0.03)]">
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

          <div className="text-xs text-gray-400 font-medium hidden sm:block">
            Answered: <strong className="text-gray-900 font-bold">{answeredCount}</strong> / {questions.length}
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

      {/* Fullscreen Required Blocking Overlay */}
      {showFullscreenOverlay && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-gray-100 max-w-md w-full p-7 text-center space-y-5 animate-in fade-in zoom-in-95">
            <div className="w-14 h-14 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto shadow-xs">
              <ShieldAlert className="w-7 h-7" />
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-gray-950">Full-Screen Mode Required</h3>
              <p className="text-xs sm:text-sm text-gray-500 mt-2 leading-relaxed">
                To prevent unfair advantages and maintain proctoring integrity, this assessment must be completed in active full-screen mode.
              </p>
            </div>

            <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-2xl text-[11px] font-semibold text-amber-800 text-left flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Exiting full screen or navigating away from this window is logged and will be flagged in your evaluation report.
              </span>
            </div>

            <Button
              type="button"
              variant="primary"
              size="lg"
              className="w-full"
              onClick={requestFullscreenMode}
              icon={<Maximize className="w-4 h-4" />}
            >
              Re-enter Full Screen Mode
            </Button>
          </div>
        </div>
      )}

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
              Confirm &amp; Submit Now
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-xs sm:text-sm text-gray-700 leading-relaxed font-medium">
            You have answered <strong className="text-gray-950 font-bold">{answeredCount}</strong> out of{' '}
            <strong className="text-gray-950 font-bold">{questions.length}</strong> questions.
          </p>
          {answeredCount < questions.length && (
            <div className="p-3.5 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-2xl font-medium flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                You have {questions.length - answeredCount} unanswered question(s). You will not be able to change your answers after submitting.
              </span>
            </div>
          )}
          <p className="text-xs text-gray-400">
            Are you sure you want to finalize your assessment submission?
          </p>
        </div>
      </Modal>
    </div>
  );
}
