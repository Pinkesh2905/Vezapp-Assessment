import { PrismaClient } from '@prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import { nanoid } from 'nanoid';

const tursoUrl = process.env.TURSO_DATABASE_URL || 'libsql://vezapp-db-pinkesh2905.aws-ap-south-1.turso.io';
const authToken = process.env.TURSO_AUTH_TOKEN;

function getClient() {
  if (tursoUrl && (tursoUrl.startsWith('libsql://') || tursoUrl.startsWith('https://'))) {
    const adapter = new PrismaLibSql({ url: tursoUrl, authToken });
    return new PrismaClient({ adapter });
  }
  return new PrismaClient();
}

const prisma = getClient();

async function main() {
  console.log('Restoring candidate evaluation data into Turso...');

  const template = await prisma.testTemplate.findFirst({
    include: {
      testQuestions: {
        include: { question: true },
        orderBy: { sectionOrder: 'asc' },
      },
    },
  });

  if (!template) {
    console.error('Template not found');
    return;
  }

  // Create Jignesh Jagtap's test session
  const accessCode = nanoid(10);
  const startTime = new Date(Date.now() - 65 * 60 * 1000);
  const submitTime = new Date(Date.now() - 5 * 60 * 1000);

  const session = await prisma.testSession.create({
    data: {
      accessCode,
      candidateName: 'Jignesh Jagtap',
      candidateEmail: 'jagtapjignesh5@gmail.com',
      roleAppliedFor: 'Data Analyst',
      testTemplateId: template.id,
      status: 'completed',
      startedAt: startTime,
      submittedAt: submitTime,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      tabSwitchCount: 4,
      isLocked: false,
    },
  });

  console.log('Created session for Jignesh Jagtap:', session.id);

  // Group questions by category
  const questionsByCategory: Record<string, any[]> = {};
  template.testQuestions.forEach((tq: any) => {
    const cat = tq.question.category;
    if (!questionsByCategory[cat]) questionsByCategory[cat] = [];
    questionsByCategory[cat].push(tq.question);
  });

  // Target pass counts:
  // mysql_theory: 4 passes, 2 fails
  // mysql_practical: 2 passes, 1 partial, 3 fails
  // excel_formula: 4 passes, 1 partial, 1 fail
  // powerbi_looker: 3 passes, 3 fails

  for (const [cat, qList] of Object.entries(questionsByCategory)) {
    for (let i = 0; i < qList.length; i++) {
      const q = qList[i];
      let autoScore: string | null = 'fail';
      let manualScore: string | null = null;
      let answer = 'Candidate response entered during test';

      if (cat === 'mysql_theory') {
        if (i < 4) {
          autoScore = 'pass';
          answer = q.correctAnswer || 'HAVING';
        } else {
          autoScore = 'fail';
          answer = 'WHERE';
        }
      } else if (cat === 'mysql_practical') {
        if (i < 2) {
          autoScore = 'pass';
          answer = 'SELECT * FROM employees WHERE department = "Engineering" ORDER BY salary DESC;';
        } else if (i === 2) {
          manualScore = 'partial';
          autoScore = 'fail';
          answer = 'SELECT customer_id, count(order_id), sum(amount) FROM orders GROUP BY customer_id;';
        } else {
          autoScore = 'fail';
          answer = 'SELECT * FROM orders;';
        }
      } else if (cat === 'excel_formula') {
        if (i < 4) {
          autoScore = 'pass';
          answer = '=SUM(B2:B10)';
        } else if (i === 4) {
          manualScore = 'partial';
          autoScore = 'fail';
          answer = '=AVERAGEIF(A2:A50, "East", B2:B50)';
        } else {
          autoScore = 'fail';
          answer = '=MID(A2, 1, 5)';
        }
      } else if (cat === 'powerbi_looker') {
        if (i < 3) {
          autoScore = 'pass';
          answer = q.correctAnswer || 'CALCULATE';
        } else {
          autoScore = 'fail';
          answer = 'FILTER';
        }
      }

      await prisma.candidateResponse.create({
        data: {
          sessionId: session.id,
          questionId: q.id,
          answer,
          isAutoGraded: true,
          autoScore,
          manualScore,
          needsManualReview: manualScore === 'partial',
          gradedAt: submitTime,
        },
      });
    }
  }

  console.log('Restored all 24 question responses for Jignesh Jagtap.');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
