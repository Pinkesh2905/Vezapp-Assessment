'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { WelcomeShell } from '@/components/brand/WelcomeShell';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ErrorNote, Spinner } from '@/components/ui/States';
import { enterFullscreen } from '@/lib/fullscreen';

export default function TestStartPage({ params }: { params: Promise<{ accessCode: string }> }) {
  const { accessCode } = React.use(params);
  const router = useRouter();
  const [session, setSession] = useState<any>(null);
  const [name, setName] = useState('');
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`/api/test/${accessCode}`)
      .then((res) => res.json())
      .then((data) => {
        if (!data.success) {
          setError(data.error || 'This test link is not valid. Check the code, or ask your interviewer.');
        } else if (data.session.isLocked || data.session.status === 'completed') {
          router.replace(`/test/${accessCode}/submitted`);
        } else if (data.session.status === 'in_progress') {
          // Already started: go straight back to the questions
          router.replace(`/test/${accessCode}/take`);
        } else {
          setSession(data.session);
          setName(data.session.candidateName || '');
          if (data.session.expired) setError('This test link has expired. Please ask your interviewer for a new one.');
        }
      })
      .catch(() => setError('Could not reach the server. Check your internet and reload this page.'));
  }, [accessCode, router]);

  const start = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please type your full name.');
      return;
    }
    setStarting(true);
    setError('');
    // Asked inside the click, as browsers require. The test page asks again if this fails.
    await enterFullscreen();
    try {
      const data = await fetch(`/api/test/${accessCode}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidateName: name.trim() }),
      }).then((r) => r.json());
      if (data.success) {
        router.push(`/test/${accessCode}/take`);
        return;
      }
      setError(data.error || 'The test did not start. Please try again.');
    } catch {
      setError('Could not reach the server. Check your internet and try again.');
    }
    setStarting(false);
  };

  if (!session) {
    return (
      <WelcomeShell>
        {error ? (
          <div className="panel mx-auto w-full max-w-lg p-7 !shadow-raised">
            <h1 className="mb-4 text-[30px] font-extrabold leading-tight text-gray-950">The test cannot be opened</h1>
            <ErrorNote>{error}</ErrorNote>
          </div>
        ) : (
          <p role="status" className="flex items-center justify-center gap-3 text-gray-600"><Spinner className="h-5 w-5" /> Opening your test</p>
        )}
      </WelcomeShell>
    );
  }

  const firstName = (session.candidateName || '').trim().split(/\s+/)[0];
  return (
    <WelcomeShell markSide="left">
      <div className="grid items-center gap-7 lg:grid-cols-[1fr_400px] lg:gap-14">
        <div>
          <h1 className="text-[38px] font-extrabold leading-[1.06] tracking-[-0.04em] text-gray-950 break-words sm:text-[54px]">
            Hello{firstName && ` ${firstName}`}, <span className="text-bar">ready?</span>
          </h1>
          <p className="mt-3 text-[17px] leading-relaxed text-gray-600">{session.testTemplate?.name}</p>
          <dl className="mt-6 flex gap-3">
            <div className="panel min-w-[120px] px-5 py-3.5"><dt className="text-sm text-gray-600">Questions</dt><dd className="text-2xl font-extrabold text-gray-950">{session.questionCount}</dd></div>
            <div className="panel min-w-[120px] px-5 py-3.5"><dt className="text-sm text-gray-600">Time</dt><dd className="text-2xl font-extrabold text-gray-950">{session.testTemplate?.timeLimitMinutes} min</dd></div>
          </dl>
          {session.sections?.length > 0 && <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-gray-600">{session.sections.join(', ')}</p>}
        </div>

        <form onSubmit={start} className="panel space-y-5 p-6 !shadow-raised sm:p-8" noValidate>
          <div>
            <h2 className="text-lg font-bold text-gray-950">Before you start</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-gray-700 marker:text-bar">
              <li>The time starts when you press Start and does not stop.</li>
              <li>You can change answers until you submit.</li>
              <li>Stay in full screen. Your interviewer sees how often you leave the test.</li>
              <li>Answers are saved as you go. If you get cut off, open the same link again.</li>
            </ul>
          </div>
          <Input label="Your full name" name="name" className="!min-h-12" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} disabled={session.expired} required />
          {error && <ErrorNote>{error}</ErrorNote>}
          <Button type="submit" size="lg" className="!min-h-14 w-full !text-[17px]" isLoading={starting} disabled={session.expired}>{starting ? 'Starting' : 'Start the test'}</Button>
        </form>
      </div>
    </WelcomeShell>
  );
}
