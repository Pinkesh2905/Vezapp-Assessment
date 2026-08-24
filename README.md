# Vezapp Candidate Assessment Platform

A web-based assessment platform built for **Vezapp Solutions LLP** to evaluate Data Analyst candidates across **MySQL**, **Excel Formulas**, and **Power BI / Looker Studio**.

---

> [!WARNING]
> **DEFAULT ADMIN CREDENTIALS WARNING:**
> The default admin login created by the database seed script is:
> - **Username:** `admin`
> - **Password:** `vezapp2026`
> 
> **You MUST change this default password before using this platform in production or hosting it publicly.**

---

## Features

- **Admin Panel:** Question bank management across 4 categories, test template builder, candidate session & access link generator, results dashboard with section scores, manual grading queue for subjective answers, and PDF report export.
- **Candidate Test Flow:** Dedicated, distraction-free section-by-section test interface, countdown timer with 5-minute & 1-minute warnings, soft anti-cheating protection (tab switch tracking & copy protection).
- **MySQL Practical Sandbox:** Read-only SQLite query execution environment seeded with `employees`, `orders`, and `customers` tables. Auto-validates query outputs against expected result sets.
- **Excel Formula Module:** Mini spreadsheet data grid preview + formula input. Auto-validates using pattern matching and basic evaluation logic with manual review fallback.
- **Branding:** Single-source configuration in `src/config/branding.ts` referencing `/public/branding/vezapp-logo.png` and Vezapp Teal (`#18E6D2`).

---

## Tech Stack

- **Framework:** Next.js 14 (App Router, React 19, TypeScript)
- **Styling:** Tailwind CSS + Lucide Icons
- **Database & ORM:** SQLite + Prisma ORM
- **SQL Sandbox:** Embedded `better-sqlite3` read-only instance
- **Code Editor:** CodeMirror 6 for SQL query input

---

## Getting Started

### 1. Prerequisites
- Node.js 18+ installed

### 2. Installation
```bash
npm install
```

### 3. Database Migration & Seeding
Set up the SQLite database and seed initial admin user, 24 sample questions, and default test template:
```bash
npm run db:migrate
```
*(Or run `npm run db:seed` separately if database is already migrated).*

### 4. Running Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

- **Admin Login:** Navigate to `http://localhost:3000/admin` (or `/admin/login`)
- **Candidate Link:** Admin can create candidates and copy unique links in format `http://localhost:3000/test/[accessCode]`

---

## Project Structure

```
c:/Projects/vezapp-candidates-test/
├── public/branding/vezapp-logo.png     # Vezapp logo
├── prisma/
│   ├── schema.prisma                    # SQLite Prisma schema
│   └── seed.ts                          # Database seed script
├── sandbox/
│   ├── schema.sql                       # Sandbox SQL tables (employees, customers, orders)
│   └── seed.sql                         # Sandbox seed dataset
├── src/
│   ├── app/                             # Next.js App Router pages & API routes
│   ├── components/                      # UI primitives, Admin & Test components
│   ├── config/branding.ts               # Brand constants (logo path, colors)
│   └── lib/                             # DB singleton, sandbox runner, scoring logic
└── README.md
```
