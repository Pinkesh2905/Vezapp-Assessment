'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, Maximize } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { Timer } from '@/components/test/Timer';
import { McqQuestion } from '@/components/test/McqQuestion';
import { ShortAnswerQuestion } from '@/components/test/ShortAnswerQuestion';
import { SqlEditor } from '@/components/test/SqlEditor';
import { ExcelGrid } from '@/components/test/ExcelGrid';
import { FormulaInput } from '@/components/test/FormulaInput';
import { QuestionNav } from '@/components/test/QuestionNav';
import { QuestionText } from '@/components/test/QuestionText';
import { useAnswerSync } from '@/components/test/useAnswerSync';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { ErrorNote, Spinner } from '@/components/ui/States';
import { getCategory } from '@/config/categories';
import { enterFullscreen } from '@/lib/fullscreen';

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
          setError(data.error || 'This test could not be loaded.');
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
      .catch(() => setError('Could not reach the server. Check your internet and try again.'))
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
      <p role="status" className="flex h-dvh items-center justify-center gap-3 text-gray-600"><Spinner className="h-5 w-5" /> Loading your questions</p>
    );
  }

  if (error || questions.length === 0) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center gap-4 p-5">
        <Logo />
        <h1 className="text-2xl font-bold text-gray-950">The test did not open</h1>
        <ErrorNote>{error || 'This test has no questions. Please tell your interviewer.'}</ErrorNote>
        <Button variant="outline" onClick={() => window.location.reload()}>Try again</Button>
      </main>
    );
  }

  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter((q) => answers[q.id]?.trim()).length;

  const isAnswered = (id: string) => Boolean(answers[id]?.trim());
  const sections = [...new Set(questions.map((q) => q.category))];
  const isLast = currentIndex === questions.length - 1;
  const saveText = saveState === 'offline' ? 'Not saved, retrying' : saveState === 'saving' ? 'Saving' : 'Saved';
  const nav = <QuestionNav questions={questions} current={currentIndex} isAnswered={isAnswered} onGo={goToQuestion} />;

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
    <div className="flex h-dvh flex-col">
      <header className="flex shrink-0 items-center justify-between gap-3 bg-white px-4 py-2 pt-[max(8px,env(safe-area-inset-top))] sm:px-6">
        <div className="flex min-w-0 items-center gap-4">
          <Logo className="h-7 sm:h-8" />
          <p className="min-w-0 truncate text-sm text-gray-600 max-md:hidden">{session.testTemplate?.name}, {session.candidateName}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {!isFullscreen && (
            <Button variant="outline" size="sm" onClick={requestFullscreenMode} aria-label="Full screen" icon={<Maximize className="h-4 w-4" aria-hidden="true" />}>
              <span className="max-sm:hidden">Full screen</span>
            </Button>
          )}
          <Timer remainingSeconds={session.remainingSeconds} onTimeExpired={handleSubmitFinal} />
        </div>
      </header>

      {/* How far the candidate is */}
      <div className="h-1 shrink-0 bg-gray-200" aria-hidden="true">
        <div className="h-full rounded-r-full bg-bar transition-[width] duration-300" style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }} />
      </div>

      <div className="flex min-h-0 flex-1">
        <main ref={mainScrollRef} className="min-w-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-10 pt-5 sm:px-8 sm:pt-7">
          <div key={currentQuestion.id} className="enter mx-auto max-w-4xl">
            <p className="mb-4 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-gray-600">
              <span className="font-semibold text-gray-950">Question {currentIndex + 1} of {questions.length}</span>
              <span>{getCategory(currentQuestion.category).sectionTitle}</span>
              <span className="capitalize">{currentQuestion.difficulty}</span>
            </p>
            {renderQuestionBody()}
          </div>
        </main>

        <aside aria-label="All questions" className="w-64 shrink-0 overflow-y-auto border-l border-gray-100 bg-white p-5 max-lg:hidden">
          <p className="mb-4 text-sm font-semibold text-gray-950">{answeredCount} of {questions.length} answered</p>
          {nav}
        </aside>
      </div>

      <footer className="shrink-0 border-t border-gray-100 bg-white px-4 py-2.5 pb-[max(10px,env(safe-area-inset-bottom))] sm:px-6">
        <div className="flex items-center justify-between gap-2">
          <Button variant="outline" onClick={() => goToQuestion(currentIndex - 1)} disabled={currentIndex === 0} icon={<ChevronLeft className="h-4 w-4" aria-hidden="true" />}>Back</Button>
          <button type="button" onClick={() => setShowSubmitModal(true)} className="min-h-11 rounded-md px-3 text-center text-sm leading-tight text-gray-700 hover:bg-gray-100 active:bg-gray-200">
            <span className="block font-semibold underline decoration-gray-300 underline-offset-4">{answeredCount}/{questions.length} answered</span>
            <span role="status" className={`mt-1 block text-xs ${saveState === 'offline' ? 'font-semibold text-wrong' : 'text-gray-500'}`}>{saveText}</span>
          </button>
          {isLast ? (
            <Button onClick={() => setShowSubmitModal(true)}>Finish</Button>
          ) : (
            <Button onClick={() => goToQuestion(currentIndex + 1)}>Next <ChevronRight className="h-4 w-4" aria-hidden="true" /></Button>
          )}
        </div>
      </footer>

      {showFullscreenOverlay && (
        <div role="dialog" aria-modal="true" aria-label="Go back to full screen" className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/60 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl bg-white p-7 shadow-raised">
            <h2 className="text-xl font-bold text-gray-950">Go back to full screen</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-gray-700">This test runs in full screen. The time keeps running, and your interviewer sees how often you leave this page.</p>
            <Button size="lg" className="mt-5 w-full" onClick={requestFullscreenMode} icon={<Maximize className="h-4 w-4" aria-hidden="true" />}>Continue in full screen</Button>
            {fullscreenBlocked && (
              <Button variant="ghost" className="mt-2 w-full whitespace-normal" onClick={() => setShowFullscreenOverlay(false)}>Your browser blocked it. Continue without full screen</Button>
            )}
          </div>
        </div>
      )}

      {submitting && (
        <div role="status" className="fixed inset-0 z-[70] flex items-center justify-center gap-3 bg-white p-6 text-gray-800">
          <Spinner className="h-5 w-5" /> Submitting your test. Please keep this page open.
        </div>
      )}

      <Modal
        isOpen={showSubmitModal}
        onClose={() => setShowSubmitModal(false)}
        title="Your answers"
        footer={
          <>
            <Button variant="outline" onClick={() => setShowSubmitModal(false)}>Keep working</Button>
            <Button onClick={handleSubmitFinal} isLoading={submitting}>Submit test</Button>
          </>
        }
      >
        <div className="space-y-5">
          {submitError && <ErrorNote>{submitError}</ErrorNote>}
          <p className="text-[15px] leading-relaxed text-gray-800">
            {answeredCount === questions.length ? 'You answered every question.' : `${questions.length - answeredCount} of ${questions.length} questions have no answer yet. Tap a white number to go to it.`} After you submit, you cannot change anything.
          </p>
          {nav}
        </div>
      </Modal>
    </div>
  );
}
