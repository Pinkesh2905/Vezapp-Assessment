import { createClient } from '@libsql/client';
import bcrypt from 'bcryptjs';
import { nanoid } from 'nanoid';

const url = 'libsql://vezapp-db-pinkesh2905.aws-ap-south-1.turso.io';
const authToken = 'eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.eyJhIjoicnciLCJpYXQiOjE3ODc1NzIzOTgsImlkIjoiMDFhMDMzOWMtZjQwMS03NjFmLWEyZDAtZTdlNjA3ZmIwOTExIiwia2lkIjoiRnM4blY1VnpSbmdhdXNkQVpVakV5blNtdXk4M1VwNVRmcGZFeVlydDZsQSIsInJpZCI6Ijc4ZjQwNTUzLTY0ZGUtNGE1Yy05NjE0LTdjYjhjMWMzZTViMyJ9.vC8mRhKC_ZKk2vsYxhKRN_C087U1hMarN5NdUm5PZGNLHV9ExSGRfDU3m7zMTOzIlsRkkcDF-cobskmHDaKXDQ';

const client = createClient({ url, authToken });

async function syncTurso() {
  console.log('--- Step 1: Initializing Turso Database Schema ---');

  // Create tables
  await client.execute(`
    CREATE TABLE IF NOT EXISTS Admin (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      passwordHash TEXT NOT NULL,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await client.execute(`
    CREATE TABLE IF NOT EXISTS Question (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      questionType TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      questionText TEXT NOT NULL,
      options TEXT,
      correctAnswer TEXT,
      expectedResultSet TEXT,
      expectedStatementType TEXT DEFAULT 'select',
      verificationQuery TEXT,
      expectedSchema TEXT,
      schemaReference TEXT,
      sampleGridData TEXT,
      acceptableFormulas TEXT,
      explanation TEXT,
      orderSensitive BOOLEAN NOT NULL DEFAULT 0,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await client.execute(`
    CREATE TABLE IF NOT EXISTS TestTemplate (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      timeLimitMinutes INTEGER NOT NULL DEFAULT 60,
      mysqlTheoryCount INTEGER NOT NULL DEFAULT 6,
      mysqlPracticalCount INTEGER NOT NULL DEFAULT 6,
      excelFormulaCount INTEGER NOT NULL DEFAULT 6,
      powerbiCount INTEGER NOT NULL DEFAULT 6,
      isActive BOOLEAN NOT NULL DEFAULT 1,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await client.execute(`
    CREATE TABLE IF NOT EXISTS TestQuestion (
      id TEXT PRIMARY KEY,
      testTemplateId TEXT NOT NULL,
      questionId TEXT NOT NULL,
      sectionOrder INTEGER NOT NULL,
      FOREIGN KEY (testTemplateId) REFERENCES TestTemplate(id) ON DELETE CASCADE,
      FOREIGN KEY (questionId) REFERENCES Question(id) ON DELETE CASCADE,
      UNIQUE (testTemplateId, questionId)
    );
  `);

  await client.execute(`
    CREATE TABLE IF NOT EXISTS TestSession (
      id TEXT PRIMARY KEY,
      accessCode TEXT UNIQUE NOT NULL,
      testTemplateId TEXT NOT NULL,
      candidateName TEXT NOT NULL,
      candidateEmail TEXT,
      roleAppliedFor TEXT,
      status TEXT NOT NULL DEFAULT 'not_started',
      startedAt DATETIME,
      submittedAt DATETIME,
      expiresAt DATETIME NOT NULL,
      tabSwitchCount INTEGER NOT NULL DEFAULT 0,
      isLocked BOOLEAN NOT NULL DEFAULT 0,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (testTemplateId) REFERENCES TestTemplate(id)
    );
  `);

  await client.execute(`
    CREATE TABLE IF NOT EXISTS CandidateResponse (
      id TEXT PRIMARY KEY,
      sessionId TEXT NOT NULL,
      questionId TEXT NOT NULL,
      answer TEXT,
      queryOutput TEXT,
      queryAttempts INTEGER NOT NULL DEFAULT 0,
      isAutoGraded BOOLEAN NOT NULL DEFAULT 0,
      autoScore TEXT,
      manualScore TEXT,
      manualNotes TEXT,
      needsManualReview BOOLEAN NOT NULL DEFAULT 0,
      gradedAt DATETIME,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (sessionId) REFERENCES TestSession(id) ON DELETE CASCADE,
      FOREIGN KEY (questionId) REFERENCES Question(id) ON DELETE CASCADE,
      UNIQUE (sessionId, questionId)
    );
  `);

  console.log('✓ All 6 tables created successfully on Turso!');

  console.log('\n--- Step 2: Seeding Turso Cloud Database ---');

  // Seed Admin user
  const adminCheck = await client.execute("SELECT id FROM Admin WHERE username = 'admin'");
  if (adminCheck.rows.length === 0) {
    const passwordHash = await bcrypt.hash('vezapp2026', 10);
    await client.execute({
      sql: 'INSERT INTO Admin (id, username, passwordHash) VALUES (?, ?, ?)',
      args: [nanoid(), 'admin', passwordHash],
    });
    console.log('✓ Admin user seeded (admin / vezapp2026)');
  } else {
    console.log('✓ Admin user already exists');
  }

  // Import existing questions from local prisma seed
  // Let's copy from local dev.db
  const Database = require('better-sqlite3');
  const path = require('path');
  const localDb = new Database(path.join(process.cwd(), 'prisma', 'dev.db'));

  const questions = localDb.prepare('SELECT * FROM Question').all();
  console.log(`Found ${questions.length} questions in local database. Migrating to Turso...`);

  for (const q of questions) {
    await client.execute({
      sql: `INSERT OR REPLACE INTO Question (
        id, category, questionType, difficulty, questionText, options, correctAnswer,
        expectedResultSet, expectedStatementType, verificationQuery, expectedSchema,
        schemaReference, sampleGridData, acceptableFormulas, explanation, orderSensitive,
        createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        q.id, q.category, q.questionType, q.difficulty, q.questionText, q.options, q.correctAnswer,
        q.expectedResultSet, q.expectedStatementType, q.verificationQuery, q.expectedSchema,
        q.schemaReference, q.sampleGridData, q.acceptableFormulas, q.explanation, q.orderSensitive ? 1 : 0,
        q.createdAt, q.updatedAt,
      ],
    });
  }
  console.log(`✓ ${questions.length} questions migrated to Turso`);

  // Migrate TestTemplate
  const templates = localDb.prepare('SELECT * FROM TestTemplate').all();
  for (const t of templates) {
    await client.execute({
      sql: `INSERT OR REPLACE INTO TestTemplate (
        id, name, description, timeLimitMinutes, mysqlTheoryCount, mysqlPracticalCount,
        excelFormulaCount, powerbiCount, isActive, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        t.id, t.name, t.description, t.timeLimitMinutes, t.mysqlTheoryCount, t.mysqlPracticalCount,
        t.excelFormulaCount, t.powerbiCount, t.isActive ? 1 : 0, t.createdAt, t.updatedAt,
      ],
    });
  }
  console.log(`✓ ${templates.length} TestTemplate(s) migrated to Turso`);

  // Migrate TestQuestions
  const testQuestions = localDb.prepare('SELECT * FROM TestQuestion').all();
  for (const tq of testQuestions) {
    await client.execute({
      sql: `INSERT OR REPLACE INTO TestQuestion (id, testTemplateId, questionId, sectionOrder) VALUES (?, ?, ?, ?)`,
      args: [tq.id, tq.testTemplateId, tq.questionId, tq.sectionOrder],
    });
  }
  console.log(`✓ ${testQuestions.length} TestQuestion link(s) migrated to Turso`);

  // Migrate Sample TestSession
  const sessions = localDb.prepare('SELECT * FROM TestSession').all();
  for (const s of sessions) {
    await client.execute({
      sql: `INSERT OR REPLACE INTO TestSession (
        id, accessCode, testTemplateId, candidateName, candidateEmail, roleAppliedFor,
        status, startedAt, submittedAt, expiresAt, tabSwitchCount, isLocked, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        s.id, s.accessCode, s.testTemplateId, s.candidateName, s.candidateEmail, s.roleAppliedFor,
        s.status, s.startedAt, s.submittedAt, s.expiresAt, s.tabSwitchCount, s.isLocked ? 1 : 0, s.createdAt,
      ],
    });
  }
  console.log(`✓ ${sessions.length} TestSession(s) migrated to Turso (including 3KhRxxLk9e)`);

  console.log('\n🎉 TURSO DATABASE SYNC & SEED 100% COMPLETE!');
}

syncTurso().catch((err) => {
  console.error('Error syncing Turso:', err);
  process.exit(1);
});
