'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { BRANDING } from '@/config/branding';
import styles from './landing.module.css';

export default function TestLandingPage({
  params,
}: {
  params: Promise<{ accessCode: string }>;
}) {
  const { accessCode } = React.use(params);
  const router = useRouter();
  const [session, setSession] = useState<any>(null);
  const [candidateName, setCandidateName] = useState('');
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fullscreenNotice, setFullscreenNotice] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/test/${accessCode}`)
      .then((res) => res.json())
      .then((data) => {
        if (!data.success) {
          setError(data.error || 'Invalid assessment link');
        } else {
          setSession(data.session);
          setCandidateName(data.session.candidateName || '');
          if (data.session.isLocked || data.session.status === 'completed') {
            router.push(`/test/${accessCode}/submitted`);
          } else if (data.session.status === 'in_progress') {
            // Already started; resume test directly
            router.push(`/test/${accessCode}/take`);
          }
        }
      })
      .catch(() => setError('Failed to connect to assessment server'))
      .finally(() => setLoading(false));
  }, [accessCode, router]);

  const handleStartTest = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedName = candidateName.trim();
    if (!trimmedName) {
      setError('Please confirm your full name before starting the assessment.');
      return;
    }

    setStarting(true);
    setError(null);
    setFullscreenNotice(null);

    // Request Fullscreen Mode directly within user click handler
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else if ((document.documentElement as any).webkitRequestFullscreen) {
        await (document.documentElement as any).webkitRequestFullscreen();
      } else if ((document.documentElement as any).msRequestFullscreen) {
        await (document.documentElement as any).msRequestFullscreen();
      }
    } catch (fsErr: any) {
      console.warn('Fullscreen request failed or restricted by browser:', fsErr);
      // We still proceed if the browser or device does not support fullscreen,
      // but if user cancelled, notice is logged.
    }

    try {
      const res = await fetch(`/api/test/${accessCode}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidateName: trimmedName }),
      });
      const data = await res.json();
      if (data.success) {
        router.push(`/test/${accessCode}/take`);
      } else {
        setError(data.error || 'Failed to initialize assessment');
        setStarting(false);
      }
    } catch {
      setError('Network error starting test. Please check your connection.');
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.page} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', color: '#5d708b', fontSize: 14 }}>
          <div style={{ width: 28, height: 28, border: '3px solid #13c9c0', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 12px' }} />
          Loading assessment details...
        </div>
      </div>
    );
  }

  if (error && !session) {
    return (
      <div className={styles.page} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <div style={{ maxWidth: 440, width: '100%', background: '#ffffff', borderRadius: 20, padding: 32, textAlign: 'center', boxShadow: '0 12px 36px rgba(13,35,63,0.08)', border: '1px solid #dce6ec' }}>
          <div style={{ width: 48, height: 48, background: '#fef2f2', color: '#dc2626', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <h2 style={{ fontSize: 18, fontWeight: 800, color: '#091f41', marginBottom: 8 }}>Access Restricted</h2>
          <p style={{ fontSize: 13, color: '#5d708b', lineHeight: 1.5 }}>{error}</p>
        </div>
      </div>
    );
  }

  const template = session?.testTemplate;
  const totalQuestions = template?.testQuestions?.length || 24;
  const timeLimitMinutes = template?.timeLimitMinutes || 60;

  return (
    <div className={styles.page}>
      {/* Background Decor */}
      <div className={styles.bg} aria-hidden="true">
        <div className={styles.arcTopRight} />
        <div className={styles.tealCorner} />
        <div className={`${styles.dots} ${styles.dotsLeft}`} />
        <div className={`${styles.dots} ${styles.dotsRight}`} />

        {/* Watermark */}
        <div className={styles.watermark}>
          <svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M25 40H275L150 260L25 40Z"
              fill="none"
              stroke="#13c9c0"
              strokeWidth="24"
              strokeLinejoin="round"
            />
            <path
              d="M86 85H214L150 195L86 85Z"
              fill="none"
              stroke="#13c9c0"
              strokeWidth="19"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* Top Header Logo */}
      <header className={styles.topbar}>
        <a href="#" className={styles.logo} aria-label="Vezapp">
          <img
            src={BRANDING.logoPath}
            alt={BRANDING.companyName}
            className={styles.logoImg}
          />
        </a>
      </header>

      {/* Main Content Layout */}
      <main className={styles.main}>
        {/* Left Side */}
        <section className={styles.left}>
          <div className={styles.leftInner}>
            <div className={styles.titleWrap}>
              <h1 className={styles.title}>
                Standard
                <br />
                <span className={styles.accent}>Data Analyst</span>
                <br />
                Assessment
              </h1>
            </div>

            <div className={styles.meta}>
              <span>Official Candidate Assessment</span>
              <span className={styles.metaDot} aria-hidden="true" />
              <span>Vezapp Solutions LLP</span>
            </div>

            {/* Assessment Details List */}
            <div className={styles.details}>
              {/* Time */}
              <div className={styles.detailRow}>
                <div className={styles.detailLabel}>
                  <span className={styles.detailIcon}>
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.8" />
                      <path d="M12 7V12L15 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    </svg>
                  </span>
                  <span>Time Allowed</span>
                </div>
                <div className={styles.detailValue}>
                  {timeLimitMinutes} Minutes
                </div>
              </div>

              {/* Total Questions */}
              <div className={styles.detailRow}>
                <div className={styles.detailLabel}>
                  <span className={styles.detailIcon}>
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                      <rect x="5" y="3.5" width="14" height="17" rx="2" stroke="currentColor" strokeWidth="1.8" />
                      <path d="M8 8H16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                      <path d="M8 12H16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                      <path d="M8 16H13" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    </svg>
                  </span>
                  <span>Total Questions</span>
                </div>
                <div className={styles.detailValue}>
                  {totalQuestions} Questions
                </div>
              </div>

              {/* Sections */}
              <div className={styles.detailRow}>
                <div className={styles.detailLabel}>
                  <span className={styles.detailIcon}>
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                      <path d="M5 8L12 4L19 8L12 12L5 8Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                      <path d="M5 12L12 16L19 12" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                      <path d="M5 16L12 20L19 16" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <span>Sections</span>
                </div>
                <div className={`${styles.detailValue} ${styles.detailValueSections}`}>
                  MySQL Theory, MySQL Practical, Excel, Power BI
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Right Side */}
        <section className={styles.right}>
          <div className={styles.rightInner}>
            {/* Instructions */}
            <div className={styles.instructions}>
              <div className={styles.instructionsHeading}>
                <span className={styles.infoIcon}>
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
                    <path d="M12 10V16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    <circle cx="12" cy="7" r="1" fill="currentColor" />
                  </svg>
                </span>
                <span>Important Instructions:</span>
              </div>

              <ul className={styles.instructionsList}>
                <li>
                  Once you click <strong>&quot;Start Assessment Now&quot;</strong>, the assessment will switch to <strong>Full Screen mode</strong> and the timer will begin.
                </li>
                <li>
                  You can navigate back and forth between questions before final submission.
                </li>
                <li>
                  Practical SQL questions include an interactive editor to run &amp; test queries against a live sample dataset.
                </li>
                <li>
                  Exiting full screen mode or switching browser tabs is monitored and flagged as an anti-cheat violation.
                </li>
              </ul>

              {/* Fullscreen requirement notice highlight */}
              <div className={styles.fullscreenNotice}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                </svg>
                <span>Full-screen mode will be automatically enabled upon starting.</span>
              </div>
            </div>

            {/* Error banner if any */}
            {error && (
              <div className={styles.errorBanner}>
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            {/* Candidate Name Form */}
            <form onSubmit={handleStartTest}>
              <div className={styles.candidate}>
                <label className={styles.candidateLabel} htmlFor="candidateName">
                  Confirm Candidate Full Name
                </label>

                <div className={styles.candidateField}>
                  <span className={styles.candidateIcon} aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <circle cx="12" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.7" />
                      <path d="M5.5 19C5.9 15.8 8.1 14.2 12 14.2C15.9 14.2 18.1 15.8 18.5 19" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    </svg>
                  </span>

                  <input
                    id="candidateName"
                    name="candidateName"
                    className={styles.candidateInput}
                    type="text"
                    value={candidateName}
                    onChange={(e) => setCandidateName(e.target.value)}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    required
                  />
                </div>
              </div>

              {/* Start Button */}
              <button
                type="submit"
                className={styles.startBtn}
                id="startAssessmentBtn"
                disabled={starting}
              >
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                  <path
                    d="M8.2 5.8C8.2 5.02 9.05 4.54 9.72 4.96L17.72 10.16C18.34 10.56 18.34 11.44 17.72 11.84L9.72 17.04C9.05 17.46 8.2 16.98 8.2 16.2V5.8Z"
                    fill="currentColor"
                  />
                </svg>
                <span>{starting ? 'Entering Fullscreen & Starting...' : 'Start Assessment Now'}</span>
              </button>
            </form>

            {/* Security Note */}
            <div className={styles.secureNote}>
              <span className={styles.secureIcon}>
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                  <path d="M12 3L19 6V11.6C19 16.1 16.3 19.5 12 21C7.7 19.5 5 16.1 5 11.6V6L12 3Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                  <path d="M8.8 12L11.2 14.3L15.5 9.9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <span>Your assessment will open in a secure proctored full-screen environment</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
