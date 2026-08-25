'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BRANDING } from '@/config/branding';
import styles from './login.module.css';

export default function AdminLoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      setError('Please enter your username.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Invalid username or password');
      }

      window.location.href = '/admin';
    } catch (err: any) {
      setError(err.message || 'Invalid login credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.loginPage}>
      {/* =====================================================
           BACKGROUND DECORATIONS
      ====================================================== */}
      <div className={styles.background} aria-hidden="true">
        <div className={styles.bgCircleTopLeft} />
        <div className={styles.bgCircleTopRight} />
        <div className={styles.bgDiagonal} />
        <div className={styles.bgBottomLeft} />

        {/* Large Vezapp watermark */}
        <div className={styles.watermark}>
          <svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M24 40H276L150 260L24 40Z"
              fill="none"
              stroke="#13c8c0"
              strokeWidth="26"
              strokeLinejoin="round"
            />
            <path
              d="M83 84H217L150 196L83 84Z"
              fill="none"
              stroke="#13c8c0"
              strokeWidth="22"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Top right dots */}
        <div className={styles.dotPattern} />

        {/* Bottom left dots */}
        <div className={`${styles.dotPattern} ${styles.dotPatternBottom}`} />
      </div>

      {/* =====================================================
           LOGO
      ====================================================== */}
      <header className={styles.topBar}>
        <Link href="/" className={styles.logo}>
          <img
            src={BRANDING.logoPath}
            alt={BRANDING.companyName}
            className={styles.logoImage}
          />
        </Link>
      </header>

      {/* =====================================================
           MAIN CONTENT
      ====================================================== */}
      <main className={styles.content}>
        {/* ===================================================
             LEFT SIDE
        ==================================================== */}
        <section className={styles.leftPanel}>
          <div className={styles.leftContent}>
            <h1 className={styles.mainTitle}>
              Vezapp
              <br />
              <span className={styles.teal}>Assessment</span>
              <br />
              Platform
            </h1>

            <div className={styles.titleLine} />

            <div className={styles.portalLabel}>
              Interviewer &amp; HR Admin Portal
            </div>

            <p className={styles.description}>
              Securely access the admin panel to manage assessments, candidates, and results.
            </p>
          </div>
        </section>

        {/* ===================================================
             RIGHT SIDE (LOGIN FORM)
        ==================================================== */}
        <section className={styles.rightPanel}>
          <div className={styles.loginContent}>
            {/* Welcome header */}
            <div className={styles.welcome}>
              <div className={styles.welcomeIcon}>
                <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path
                    d="M16 3L27 7V14.8C27 21.4 22.7 26.9 16 29C9.3 26.9 5 21.4 5 14.8V7L16 3Z"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M11 16L14.2 19L21 12"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              <div>
                <h2 className={styles.welcomeTitle}>Welcome Back</h2>
                <p className={styles.welcomeSubtitle}>
                  Sign in to continue to your admin panel.
                </p>
              </div>
            </div>

            {error && (
              <div className={styles.errorBanner}>
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleLogin} autoComplete="on" noValidate>
              {/* Username */}
              <div className={styles.formGroup}>
                <label className={styles.formLabel} htmlFor="username">
                  Username
                </label>

                <div className={styles.inputWrapper}>
                  <div className={styles.inputIcon}>
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.8" />
                      <path
                        d="M5.5 19C5.9 15.8 8.2 14 12 14C15.8 14 18.1 15.8 18.5 19"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>

                  <input
                    id="username"
                    name="username"
                    className={`${styles.formInput} ${error && !username ? styles.formInputError : ''}`}
                    type="text"
                    placeholder="Enter your username"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (error) setError(null);
                    }}
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div className={styles.formGroup}>
                <label className={styles.formLabel} htmlFor="password">
                  Password
                </label>

                <div className={styles.inputWrapper}>
                  <div className={styles.inputIcon}>
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <rect
                        x="5"
                        y="10"
                        width="14"
                        height="10"
                        rx="2"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      />
                      <path
                        d="M8 10V7.5C8 5.29 9.79 3.5 12 3.5C14.21 3.5 16 5.29 16 7.5V10"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                      <circle cx="12" cy="15" r="1.2" fill="currentColor" />
                    </svg>
                  </div>

                  <input
                    id="password"
                    name="password"
                    className={`${styles.formInput} ${error && !password ? styles.formInputError : ''}`}
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    required
                  />

                  <button
                    id="passwordToggle"
                    className={styles.passwordToggle}
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {!showPassword ? (
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path
                          d="M2.5 12C4.9 8.4 8 6.5 12 6.5C16 6.5 19.1 8.4 21.5 12C19.1 15.6 16 17.5 12 17.5C8 17.5 4.9 15.6 2.5 12Z"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinejoin="round"
                        />
                        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path
                          d="M3 3L21 21"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                        <path
                          d="M10.6 10.7C10.2 11.1 10 11.5 10 12C10 13.1 10.9 14 12 14C12.5 14 12.9 13.8 13.3 13.4"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                        <path
                          d="M6.6 6.7C4.9 8 3.6 9.7 2.5 12C4.9 15.6 8 17.5 12 17.5C14 17.5 15.8 17 17.3 16"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                        <path
                          d="M9.9 6.7C10.6 6.5 11.3 6.5 12 6.5C16 6.5 19.1 8.4 21.5 12C20.5 13.5 19.3 14.8 18 15.8"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button className={styles.loginBtn} type="submit" disabled={loading}>
                {loading ? (
                  <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                ) : (
                  <>
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                      <path d="M10 17L15 12L10 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M15 12H3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                      <path d="M15 4H19C20.1 4 21 4.9 21 6V18C21 19.1 20.1 20 19 20H15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                    <span>Sign In to Admin Panel</span>
                  </>
                )}
              </button>
            </form>

            <div className={styles.demoHint}>
              Default credentials: <code className={styles.demoCode}>admin</code> / <code className={styles.demoCode}>vezapp2026</code>
            </div>
          </div>
        </section>
      </main>

      {/* =====================================================
           FOOTER
      ====================================================== */}
      <footer className={styles.footer}>
        <div className={styles.footerMain}>
          <svg
            className={styles.footerShield}
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M12 3L20 6V11.7C20 16.5 16.9 20.3 12 22C7.1 20.3 4 16.5 4 11.7V6L12 3Z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M8.7 12L11 14.3L15.6 9.7"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <span>Secure</span>
          <span className={styles.footerDot}>•</span>
          <span>Reliable</span>
          <span className={styles.footerDot}>•</span>
          <span>Built for Assessments</span>
        </div>

        <div className={styles.copyright}>
          © {new Date().getFullYear()} Vezapp Solutions. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
