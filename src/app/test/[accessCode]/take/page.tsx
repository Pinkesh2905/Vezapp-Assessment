'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { TestHeader } from '@/components/layout/TestHeader';
import { Timer } from '@/components/test/Timer';
import { ProgressBar } from '@/components/test/ProgressBar';
import { McqQuestion } from '@/components/test/McqQuestion';
import { ShortAnswerQuestion } from '@/components/test/ShortAnswerQuestion';
import { SqlEditor } from '@/components/test/SqlEditor';
import { ExcelGrid } from '@/components/test/ExcelGrid';
import { FormulaInput } from '@/components/test/FormulaInput';
import { QuestionText } from '@/components/test/QuestionText';
import { useAnswerSync } from '@/components/test/useAnswerSync';
import { getCategory } from '@/config/categories';
import { enterFullscreen } from '@/lib/fullscreen';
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
  const [queryRuns, setQueryRuns] = useState<Record<string, number>>({});
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [showSubmitModal, setShowSubmitModal] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Fullscreen state tracking
  const [isFullscreen, setIsFullscreen] = useState<boolean>(true);
  const [showFullscreenOverlay, setShowFullscreenOverlay] = useState<boolean>(false);
  const hasInitializedFullscreenRef = useRef(false);
  const mainScrollRef = useRef<HTMLDivElement>(null);
  const [fullscreenBlocked, setFullscreenBlocked] = useState<boolean>(false);
  /** Set once the test is being submitted: leaving full screen then is not a violation */
  const finishedRef = useRef(false);
  const answersRef = useRef<Record<string, string>>({});

  const goToSubmitted = useCallback(() => {
    finishedRef.current = true;
    router.replace(`/test/${accessCode}/submitted`);
  }, [accessCode, router]);
  const { save, pause, resume, saveState } = useAnswerSync(accessCode, goToSubmitted);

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
            goToSubmitted();
            return;
          }
          if (data.session.status === 'not_started') {
            // Opened this page directly: go back to the start page, where the timer is started
            router.replace(`/test/${accessCode}`);
            return;
          }

          const qList = data.session.testTemplate?.testQuestions.map((tq: any) => tq.question) || [];
          setQuestions(qList);

          // Populate existing answers
          const answerMap: Record<string, string> = {};
          const outputMap: Record<string, any> = {};
          const runMap: Record<string, number> = {};
          data.session.responses.forEach((resp: any) => {
            if (resp.answer) answerMap[resp.questionId] = resp.answer;
            if (resp.queryAttempts) runMap[resp.questionId] = resp.queryAttempts;
            if (resp.queryOutput) {
              try {
                outputMap[resp.questionId] = JSON.parse(resp.queryOutput);
              } catch {
                // ignore
              }
            }
          });
          answersRef.current = answerMap;
          setAnswers(answerMap);
          setQueryOutputs(outputMap);
          setQueryRuns(runMap);
        }
      })
      .catch(() => setError('Network error fetching test session'))
      .finally(() => setLoading(false));
  }, [accessCode, router, goToSubmitted]);

  // Switching tabs fires both "left full screen" and "page hidden": count that as one violation
  const lastViolationRef = useRef(0);
  const logViolation = useCallback(() => {
    if (finishedRef.current || Date.now() - lastViolationRef.current < 1500) return;
    lastViolationRef.current = Date.now();
    fetch(`/api/test/${accessCode}/tab-switch`, { method: 'POST', keepalive: true }).catch(() => {});
  }, [accessCode]);

  // Fullscreen Detection & Anti-Cheat Monitor
  useEffect(() => {
    // iPhones and some embedded browsers have no full-screen mode: never lock those candidates out
    const supported = document.fullscreenEnabled || (document as any).webkitFullscreenEnabled;
    if (!supported) return;

    const checkFullscreen = () => {
      if (finishedRef.current) return;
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
          logViolation();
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
  }, [logViolation]);

  // Anti-Cheat: Visibility Change Listener (Tab Switch Tracking)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        logViolation();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [logViolation]);

  // Soft Copy Protection
  useEffect(() => {
    const preventCopy = (e: Event) => e.preventDefault();
    document.addEventListener('contextmenu', preventCopy);
    return () => document.removeEventListener('contextmenu', preventCopy);
  }, []);

  const requestFullscreenMode = async () => {
    if (await enterFullscreen()) {
      setShowFullscreenOverlay(false);
      setIsFullscreen(true);
    } else {
      setFullscreenBlocked(true);
    }
  };

  const handleAnswerChange = (val: string) => {
    if (!currentQuestion || submitting) return;
    const questionId = currentQuestion.id;
    answersRef.current = { ...answersRef.current, [questionId]: val };
    setAnswers(answersRef.current);
    save(questionId, val);
  };

  const goToQuestion = (index: number) => {
    setCurrentIndex(index);
    setShowSubmitModal(false);
    mainScrollRef.current?.scrollTo({ top: 0 });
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

  const submittingRef = useRef(false);
  const handleSubmitFinal = async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    pause();

    // All answers are sent again with the submit, so nothing is lost if an autosave failed
    let message = 'Could not reach the server. Your answers are safe on this screen. Check your internet and try again.';
    for (let attempt = 0; attempt < 4; attempt++) {
      if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
      try {
        const res = await fetch(`/api/test/${accessCode}/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ answers: answersRef.current }),
        });
        const data = await res.json();
        if (data.success) {
          finishedRef.current = true;
          try {
            if (document.fullscreenElement) await document.exitFullscreen();
          } catch {
            // ignore
          }
          goToSubmitted();
          return;
        }
        if (res.status < 500) {
          message = data.error || message;
          break;
        }
      } catch {
        // network problem: try again
      }
    }
    submittingRef.current = false;
    setSubmitting(false);
    setSubmitError(message);
    setShowSubmitModal(true);
    resume();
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

  const isAnswered = (q: any) => Boolean(answers[q.id]?.trim());
  const sections = [...new Set(questions.map((q) => q.category))];
  const category = getCategory(currentQuestion.category);
  const sectionTitle = `Section ${sections.indexOf(currentQuestion.category) + 1} of ${sections.length}: ${category.sectionTitle}`;

  // Render question UI component
  const renderQuestionBody = () => {
    if (!currentQuestion) return null;
    const currentAns = answers[currentQuestion.id] || '';

    if (currentQuestion.questionType === 'mcq') {
      let opts: string[] = [];
      try {
        opts = typeof currentQuestion.options === 'string' ? JSON.parse(currentQuestion.options) : currentQuestion.options;
      } catch {
        opts = [];
      }
      return (
        <McqQuestion
          key={currentQuestion.id}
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
          initialRunCount={queryRuns[currentQuestion.id] || 0}
          onQueryChange={handleAnswerChange}
          onResult={(output, runs) => {
            setQueryOutputs((prev) => ({ ...prev, [currentQuestion.id]: output }));
            setQueryRuns((prev) => ({ ...prev, [currentQuestion.id]: runs }));
          }}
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
          <QuestionText text={currentQuestion.questionText} />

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
              remainingSeconds={session.remainingSeconds}
              onTimeExpired={handleSubmitFinal}
            />
          }
        />
      </div>

      {/* 2. Scrollable Middle Area (Flex 1, Independent Scroll) */}
      <main
        ref={mainScrollRef}
        className="flex-1 overflow-y-auto w-full px-3 py-4 sm:px-6 md:px-8 overscroll-contain"
      >
        <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6 pb-16">
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100/90 shadow-[0_2px_18px_rgba(0,0,0,0.03)] p-4 sm:p-8 space-y-5 sm:space-y-6">
            {/* Section Header */}
            <div className="border-b border-gray-100 pb-3 sm:pb-4 flex flex-col xs:flex-row xs:items-center justify-between gap-1.5">
              <h2 className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                {sectionTitle}
              </h2>
              <span className="text-xs text-gray-400 font-medium">
                Difficulty: <strong className="capitalize text-gray-800 font-bold">{currentQuestion.difficulty}</strong>
              </span>
            </div>

            {/* Progress Bar */}
            <ProgressBar
              current={currentIndex + 1}
              total={questions.length}
              categoryName={category.label}
            />

            {/* Question Body */}
            <div className="pt-2">{renderQuestionBody()}</div>
          </div>
        </div>
      </main>

      {/* 3. Action Bar (Fixed at Bottom, Shrink 0, Thumb-Reachable on Mobile) */}
      <footer className="shrink-0 bg-white/95 backdrop-blur-md border-t border-gray-100 px-4 py-3 sm:px-6 sm:py-4 z-30 shadow-[0_-4px_20px_rgba(0,0,0,0.03)]">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <Button
            variant="outline"
            size="md"
            onClick={handlePrev}
            disabled={currentIndex === 0}
            className="flex-1 sm:flex-none"
            icon={<ChevronLeft className="w-4 h-4" />}
          >
            Previous
          </Button>

          <button
            type="button"
            onClick={() => setShowSubmitModal(true)}
            className="text-xs text-gray-500 font-medium text-center cursor-pointer hover:text-gray-900 min-h-[36px] px-2"
          >
            <span className="block">
              Answered: <strong className="text-gray-900 font-bold">{answeredCount}</strong> / {questions.length}
            </span>
            <span className={`block text-[11px] ${saveState === 'offline' ? 'text-rose-600 font-bold' : 'text-gray-400'}`}>
              {saveState === 'offline' ? 'Not saved, retrying...' : saveState === 'saving' ? 'Saving...' : 'All answers saved'}
            </span>
          </button>

          <div className="flex-1 sm:flex-none flex items-center justify-end">
            {currentIndex < questions.length - 1 ? (
              <Button
                variant="primary"
                size="md"
                onClick={handleNext}
                className="w-full sm:w-auto"
                icon={<ChevronRight className="w-4 h-4" />}
              >
                Next Question
              </Button>
            ) : (
              <Button
                variant="primary"
                size="md"
                onClick={() => setShowSubmitModal(true)}
                className="w-full sm:w-auto"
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
              Enter Full Screen Mode
            </Button>
            {fullscreenBlocked && (
              <button
                type="button"
                onClick={() => setShowFullscreenOverlay(false)}
                className="text-xs font-semibold text-gray-500 underline cursor-pointer"
              >
                Your browser blocked full screen. Continue without it
              </button>
            )}
          </div>
        </div>
      )}

      {submitting && (
        <div className="fixed inset-0 z-[70] bg-white/90 flex items-center justify-center p-4 text-center text-sm text-gray-600 font-medium">
          <div>
            <div className="animate-spin w-7 h-7 border-3 border-[#12C9C0] border-t-transparent rounded-full mx-auto mb-3" />
            Submitting your test. Please do not close this window.
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      <Modal
        isOpen={showSubmitModal}
        onClose={() => setShowSubmitModal(false)}
        title="Review &amp; Submit"
        footer={
          <>
            <Button variant="outline" onClick={() => setShowSubmitModal(false)}>
              Back to Test
            </Button>
            <Button variant="primary" onClick={handleSubmitFinal} isLoading={submitting}>
              Submit Test Now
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
                You have {questions.length - answeredCount} unanswered question(s), shown in amber. Click a number to go to that question.
              </span>
            </div>
          )}
          <div className="flex flex-wrap gap-1.5">
            {questions.map((q, i) => (
              <button
                key={q.id}
                type="button"
                onClick={() => goToQuestion(i)}
                aria-label={`Go to question ${i + 1}, ${isAnswered(q) ? 'answered' : 'not answered'}`}
                className={`w-9 h-9 rounded-lg border text-xs font-bold cursor-pointer ${
                  isAnswered(q) ? 'bg-[#E6FAF8] border-teal-200 text-[#0F9688]' : 'bg-amber-50 border-amber-300 text-amber-800'
                } ${i === currentIndex ? 'ring-2 ring-[#081B3A]' : ''}`}
              >
                {i + 1}
              </button>
            ))}
          </div>
          {submitError && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-2xl font-medium">{submitError}</div>
          )}
          <p className="text-xs text-gray-400">You cannot change your answers after submitting.</p>
        </div>
      </Modal>
    </div>
  );
}
