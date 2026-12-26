'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { BRANDING } from '@/config/branding';
import styles from './homepage.module.css';

export default function RootHomePage() {
  const router = useRouter();
  const [accessCode, setAccessCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const sanitized = e.target.value.replace(/[^a-zA-Z0-9_-]/g, '');
    setAccessCode(sanitized);
    if (error) setError(null);
  };

  const handleAccessSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = accessCode.trim();

    if (!code) {
      setError('Please enter your assessment access code.');
      return;
    }

    if (code.length < 4) {
      setError('Please enter a valid assessment access code.');
      return;
    }

    router.push(`/test/${code}`);
  };

  return (
    <div className={styles.page}>
      {/* =====================================================
           HEADER
      ====================================================== */}
      <div className={styles.headerWrap}>
        <header className={styles.header}>
          <Link href="/" className={styles.brand}>
            <img
              src={BRANDING.logoPath}
              alt={BRANDING.companyName}
              className={styles.logoImage}
            />

            <div className={styles.brandDivider} />

            <div className={styles.brandCopy}>
              <div className={styles.brandName}>Vezapp Solutions</div>
              <div className={styles.brandSubtitle}>Candidate Assessment Platform</div>
            </div>
          </Link>

          <Link href="/admin/login" className={styles.adminBtn} aria-label="Interviewer or Admin Login">
            <span className={styles.shield} aria-hidden="true" />
            <span className={styles.adminBtnText}>Interviewer / Admin Login</span>
          </Link>
        </header>
      </div>

      {/* =====================================================
           HERO & ACCESS CARD
      ====================================================== */}
      <main>
        <section className={styles.hero}>
          <div className={styles.dotGrid} aria-hidden="true" />
          <div className={styles.heroSymbol} aria-hidden="true" />

          <div className={styles.eyebrow}>Welcome to Vezapp</div>

          <h1 className={styles.heroTitle}>
            Data Analyst Skill
            <br />
            <span className={styles.accent}>Evaluation</span> Platform
          </h1>

          <p className={styles.heroDescription}>
            Structured, auto-evaluated skill assessments for MySQL, Excel, Looker Studio / Power BI, Logical Thinking and Use of AI.
          </p>

          {/* =================================================
               ACCESS CARD
          ================================================== */}
          <div className={styles.accessCard}>
            <div className={styles.accessHeading}>
              <div className={styles.accessIcon}>
                <div className={styles.keyIcon} aria-hidden="true" />
              </div>

              <div className={styles.accessTitle}>
                Candidate Assessment Access Code
              </div>
            </div>

            <form onSubmit={handleAccessSubmit}>
              <input
                id="accessCode"
                className={`${styles.codeInput} ${error ? styles.codeInputError : ''}`}
                type="text"
                maxLength={40}
                autoComplete="off"
                spellCheck={false}
                placeholder="Enter 10-character code (e.g. ABCD1234EF)"
                aria-label="Candidate assessment access code"
                value={accessCode}
                onChange={handleInputChange}
              />

              {error && (
                <div className={styles.errorMessage}>
                  <span>⚠️</span> {error}
                </div>
              )}

              <button type="submit" className={styles.enterBtn}>
                <span className={styles.arrow} aria-hidden="true">→</span>
                <span>Enter Assessment</span>
              </button>

              <div className={styles.directLink}>
                <span className={styles.linkIcon} aria-hidden="true">↗</span>
                <span>
                  Received a direct test link? Click your invitation URL to launch your test.
                </span>
              </div>
            </form>
          </div>
        </section>

        {/* ===================================================
             ASSESSMENT CARDS (SKILLS)
        ==================================================== */}
        <section className={styles.skillsSection} aria-label="Assessment areas">
          {/* Card 1: MySQL */}
          <article className={styles.skillCard}>
            <div className={`${styles.skillIcon} ${styles.skillIconMysql}`}>
              <div className={styles.dbShape} aria-hidden="true" />
            </div>

            <div className={styles.skillContent}>
              <div className={styles.skillTitle}>
                <span className={styles.titleDesktop}>1. MySQL Theory &amp; Practical</span>
                <span className={styles.titleMobile}>1. MySQL</span>
              </div>
              <div className={styles.skillDescription}>
                Live query execution against sandboxed company datasets.
              </div>
            </div>

            <div className={`${styles.skillArrow} ${styles.mysqlArrow}`} aria-hidden="true">
              →
            </div>
          </article>

          {/* Card 2: Excel */}
          <article className={styles.skillCard}>
            <div className={`${styles.skillIcon} ${styles.skillIconExcel}`}>
              <div className={styles.sheetShape} aria-hidden="true" />
            </div>

            <div className={styles.skillContent}>
              <div className={styles.skillTitle}>
                <span className={styles.titleDesktop}>2. Excel Formulas</span>
                <span className={styles.titleMobile}>2. Excel</span>
              </div>
              <div className={styles.skillDescription}>
                Spreadsheet logic validation with formula evaluation.
              </div>
            </div>

            <div className={`${styles.skillArrow} ${styles.excelArrow}`} aria-hidden="true">
              →
            </div>
          </article>

          {/* Card 3: Power BI */}
          <article className={styles.skillCard}>
            <div className={`${styles.skillIcon} ${styles.skillIconPower}`}>
              <div className={styles.bars} aria-hidden="true">
                <div className={`${styles.bar} ${styles.barOne}`} />
                <div className={`${styles.bar} ${styles.barTwo}`} />
                <div className={`${styles.bar} ${styles.barThree}`} />
              </div>
            </div>

            <div className={styles.skillContent}>
              <div className={styles.skillTitle}>
                <span className={styles.titleDesktop}>3. Looker &amp; Power BI</span>
                <span className={styles.titleMobile}>3. Looker</span>
              </div>
              <div className={styles.skillDescription}>
                Data sources, calculated fields, and dashboard scenarios.
              </div>
            </div>

            <div className={`${styles.skillArrow} ${styles.powerArrow}`} aria-hidden="true">
              →
            </div>
          </article>
        </section>

        {/* ===================================================
             FEATURE STRIP (FOOTER BANNER)
        ==================================================== */}
        <section className={styles.featureStripWrap}>
          <div className={styles.featureStrip}>
            <div className={styles.feature}>
              <div className={`${styles.featureIcon} ${styles.featureIconShield}`} aria-hidden="true" />
              <div>
                <div className={styles.featureTitle}>Secure &amp; Proctored</div>
                <div className={styles.featureText}>Ensuring integrity and fairness</div>
              </div>
            </div>

            <div className={styles.feature}>
              <div className={`${styles.featureIcon} ${styles.featureIconClock}`} aria-hidden="true" />
              <div>
                <div className={styles.featureTitle}>Auto-Evaluated</div>
                <div className={styles.featureText}>Instant results and insights</div>
              </div>
            </div>

            <div className={styles.feature}>
              <div className={`${styles.featureIcon} ${styles.featureIconGraph}`} aria-hidden="true" />
              <div>
                <div className={styles.featureTitle}>Job-Relevant Skills</div>
                <div className={styles.featureText}>Real-world scenarios &amp; datasets</div>
              </div>
            </div>
          </div>

          <div className={styles.copyright}>
            © {new Date().getFullYear()} {BRANDING.companyName}. All rights reserved.
          </div>
        </section>
      </main>
    </div>
  );
}
