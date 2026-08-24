# Vezapp Candidate Assessment Platform — Project Instructions

> **Document Purpose:** This file contains the complete, original project requirements and specifications for the Vezapp Candidate Assessment Platform. It serves as the single source of truth for all development work.

---

## 1. Project Overview

Build a web-based **Candidate Assessment Platform** for **Vezapp Solutions LLP**, used internally by HR/hiring managers to test Data Analyst candidates on three skill areas:

1. **MySQL** — theory (MCQ/short answer) + practical (write & execute real SQL queries against a sample database, auto-validated against expected output).
2. **Excel** — formula-writing questions (candidate types the formula; system validates logic/output, not just exact string match).
3. **Power BI / Looker Studio** — theory and concept-based questions (MCQ, short answer, scenario-based).

The platform has two user roles:

- **Admin (HR/Interviewer)** — creates and manages question banks, creates test sessions, assigns tests to candidates, reviews results, and manually grades subjective answers.
- **Candidate** — takes an assigned test via a unique link/access code, answers questions section by section within a time limit, and submits.

The end goal: replace ad-hoc, manual interview question sheets with a structured, repeatable, auto-scored (where possible) testing system that produces a clear report per candidate.

---

## 2. Branding & Design Requirements

- **Minimal, clean, professional UI** — generous white space, no visual clutter, no unnecessary animations or gradients. Think "modern SaaS admin tool" (similar aesthetic to Notion, Linear, or Google Forms), not a flashy consumer app.
- **Color palette:** Neutral base (white / very light grey backgrounds, dark charcoal text) with **one accent color** pulled from the Vezapp brand for buttons, links, active states, and progress indicators. Use that accent sparingly — for emphasis, not decoration.
- **Typography:** One clean sans-serif font family throughout (e.g., Inter, or system font stack). Clear hierarchy: page titles, section headers, body text, helper/muted text — no more than 3–4 font sizes total.
- **Logo:** Reserve a `/public/branding/` (or equivalent static assets) folder for the Vezapp logo. Use it in:
  - The top-left of the navbar/header on every page (Admin and Candidate views).
  - The test start/welcome screen, centered above the test title.
  - The final results/report PDF or summary export, top-right or top-left header.
  Load the logo from a single config/constant (e.g., `logoPath` in a `branding.config` file) so swapping the logo file later doesn't require touching component code.
- **Layout:** Card-based sections with clear spacing, a persistent but unobtrusive progress indicator during tests (e.g., "Question 6 of 20" + a thin progress bar), and a sticky/fixed "Next / Submit" action area so the candidate never has to hunt for the button.
- **Responsiveness:** Fully usable on desktop and tablet at minimum (this is primarily used at a desk during interviews, but should not break on smaller screens).
- **No visual noise during the test itself** — while a candidate is taking the test, hide all admin navigation, marketing elements, or unrelated UI; keep the screen focused purely on the current question and navigation controls.

---

## 3. Tech Stack (recommended — adjust only if Antigravity's environment requires otherwise)

- **Frontend:** React (with TypeScript) + a lightweight component library or Tailwind CSS for styling, kept minimal and utility-based rather than a heavy pre-styled UI kit.
- **Backend:** Node.js (Express or a similar lightweight framework), or a full-stack framework like Next.js if that simplifies routing between Admin and Candidate views.
- **Database:** SQLite (via better-sqlite3 or Prisma) for simplicity in a self-hosted internal tool — stores question banks, test sessions, candidate responses, and scores. Use a proper schema/migrations approach, not raw ad-hoc SQL scattered through the app.
- **SQL Practical Sandbox:** An embedded, sandboxed SQLite instance seeded with sample tables (see Section 5) that candidate queries run against **read-only** — never allow write/drop/alter statements in the candidate sandbox; validate and reject anything other than `SELECT` statements.
- **Auth:** Simple admin login (username/password, stored hashed). Candidates access tests via a unique, time-limited link or access code — no account/signup required for candidates.
- **Export:** Ability to export a candidate's results as PDF (or at minimum, a clean printable results page) including logo, candidate name, section-wise scores, and admin notes.

---

## 4. Core Modules & Features

### 4.1 Admin Panel

- **Question Bank Manager** — CRUD interface for questions, organized by category:
  - `MySQL Theory` (MCQ or short text answer)
  - `MySQL Practical` (query-writing task + reference schema + expected result set for auto-validation)
  - `Excel Formula` (scenario description + expected formula pattern/logic + acceptable alternative formulas)
  - `Power BI / Looker Studio` (MCQ or short text answer)
  Each question stores: question text, category, difficulty (Easy/Medium/Hard), correct answer / validation logic, and optional explanation shown in the report.
- **Test Builder** — Admin selects how many questions from each category to include (e.g., 6 MySQL theory + 6 MySQL practical + 6 Excel + 6 Power BI), sets a total time limit, and generates a test template that can be reused across candidates.
- **Candidate & Session Management** — Admin adds a candidate (name, email/role applied for), assigns a test template, and generates a unique access link. Dashboard shows status per candidate: Not Started / In Progress / Completed.
- **Results Dashboard** — Table of all candidates with overall score, per-section score, time taken, and status. Clicking a candidate opens a detailed report: every question, the candidate's answer, the correct/expected answer, auto-graded pass/fail where applicable, and a free-text field for the admin's manual notes/rating on subjective answers.
- **Manual Grading Queue** — A dedicated view listing all theory/short-answer responses that need human review, so the admin isn't hunting through the full report to grade subjective items.

### 4.2 Candidate Test-Taking Flow

- **Landing/Start screen** — Vezapp logo, test name, instructions (time limit, number of questions, no negative marking, etc.), and a "Start Test" button. Capture candidate name/confirmation if not pre-filled via the link.
- **Section-by-section flow** — Group questions by category (MySQL Theory → MySQL Practical → Excel → Power BI/Looker Studio) with a clear section header so the candidate always knows what they're being tested on.
- **MySQL Practical question UI** — Shows the schema reference (table names + columns) alongside a code editor (syntax-highlighted SQL input box). Candidate can click "Run Query" to execute against the sandbox and preview the result set before final submission, so they can self-check their work — but the run count or query attempts can optionally be logged for the admin's visibility.
- **Excel Formula question UI** — Shows a small sample data grid (mini spreadsheet-style table, read-only) as context, with a single-line formula input box below it where the candidate types their formula.
- **MCQ / theory question UI** — Simple, clear radio-button or short text input, one question per screen (or a scrollable single-section screen — pick one pattern and use it consistently).
- **Timer** — Visible countdown timer for the overall test (and optionally per section). Auto-submit when time expires, with a clear warning at 5 minutes and 1 minute remaining.
- **Submission** — Confirmation screen before final submit ("You have answered 18 of 20 questions — submit anyway?"), then a simple "Thank you, your test has been submitted" screen after — no scores shown to the candidate at this stage.

### 4.3 Auto-Scoring Logic

- **MCQ/Theory (objective):** Exact or normalized string/option match.
- **MySQL Practical:** Run the candidate's query against the sandboxed sample database; compare the returned result set (rows/columns, order-insensitive unless the question explicitly requires ordering) against the pre-stored expected result set for that question. Mark Pass/Fail, and store the actual query run plus its output in the report for the admin to review manually if needed.
- **Excel Formula:** Since formula phrasing can vary (e.g., `VLOOKUP` vs `INDEX-MATCH` both being acceptable), validate primarily by **evaluating the formula's logic/output against the sample grid** rather than exact string matching, where feasible. Where full formula evaluation isn't practical to build, fall back to a configurable list of "acceptable formula patterns" per question that the admin defines, and flag anything else for manual review rather than auto-failing it.
- **Free-text theory questions:** Always routed to manual grading — do not attempt to auto-score open-ended answers.

---

## 5. Sample Data for the MySQL Practical Sandbox

Seed the sandbox with a small, realistic dataset so practical questions have something real to query, for example:

- `employees(emp_id, emp_name, department, salary, join_date)`
- `orders(order_id, customer_id, product, amount, order_date)`
- `customers(customer_id, customer_name, city)`

Make this schema (and the seed data) easy to extend later — new question categories may need their own sample tables.

---

## 6. Non-Functional Requirements

- **Data integrity:** Once a candidate submits a test, their answers should be locked/read-only in the database.
- **Basic anti-cheating measures (soft):** Disable right-click/copy-paste on question text where reasonable, and optionally log if the candidate switches browser tabs during the test (visibility change event) — surfaced to the admin as a flag, not used to auto-disqualify.
- **Performance:** The SQL sandbox must reset cleanly between candidates/sessions so one candidate's queries never affect another's results.
- **Simplicity first:** This is an internal tool for a small team — prioritize a clean, reliable, easy-to-maintain codebase over premature scalability. Avoid over-engineering (no need for microservices, complex auth providers, etc.).
- **Local/self-hosted friendly:** Should be runnable locally or on a small internal server without requiring paid third-party services.

---

## 7. Suggested Build Order (for the agent to follow)

1. Scaffold the project (frontend + backend + database schema/migrations).
2. Set up branding config + logo placeholder integration (`/public/branding/vezapp-logo.png`) and the base layout/theme (colors, typography, spacing tokens) before building individual pages.
3. Build the Admin Question Bank CRUD (all 4 categories) with a working database.
4. Build the Test Builder + Candidate/session management.
5. Build the Candidate test-taking flow (theory + MCQ first, since it's simplest).
6. Add the MySQL Practical module with the sandboxed query runner and result-set comparison scoring.
7. Add the Excel Formula module with sample-grid UI and validation logic.
8. Build the Results Dashboard + individual candidate report view + manual grading queue.
9. Add PDF/print export for the final report.
10. Polish UI pass: consistent spacing, empty states, loading states, and responsive checks across Admin and Candidate views.

---

## 8. Deliverable Expectations

- A working local dev setup with clear instructions (`README.md`) on how to run it (install steps, seed data command, default admin login).
- Clean, componentized, commented code — this will likely be extended later with more question categories or a new skill area.
- A dedicated `branding/` or `assets/branding/` folder clearly documented as the place to drop in the final Vezapp logo file and update brand color(s).
