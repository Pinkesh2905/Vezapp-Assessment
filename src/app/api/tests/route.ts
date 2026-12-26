import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { db } from '@/lib/db';
import { CATEGORIES } from '@/config/categories';
import { pickFromBank, type DifficultyMix } from '@/lib/test-builder';

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const [templates, bankRows] = await Promise.all([
      db.testTemplate.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          _count: { select: { testQuestions: true, sessions: true } },
          testQuestions: { select: { question: { select: { category: true } } } },
        },
      }),
      db.question.groupBy({ by: ['category', 'difficulty'], _count: { _all: true } }),
    ]);

    // Questions available per category and level, for the test builder
    const bank: Record<string, Record<string, number>> = {};
    for (const row of bankRows) {
      bank[row.category] ??= { easy: 0, medium: 0, hard: 0 };
      bank[row.category][row.difficulty] = row._count._all;
    }

    return NextResponse.json({
      success: true,
      bank,
      templates: templates.map(({ testQuestions, ...t }) => {
        const sectionCounts: Record<string, number> = {};
        for (const tq of testQuestions) {
          sectionCounts[tq.question.category] = (sectionCounts[tq.question.category] || 0) + 1;
        }
        return { ...t, sectionCounts };
      }),
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch test templates' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const body = await request.json();
    const name = String(body.name || '').trim();
    const timeLimitMinutes = Number(body.timeLimitMinutes ?? 60);
    const mix: DifficultyMix = ['easy', 'medium', 'hard'].includes(body.difficulty) ? body.difficulty : 'mixed';

    if (!name) {
      return NextResponse.json({ success: false, error: 'Test template name is required' }, { status: 400 });
    }
    if (!Number.isInteger(timeLimitMinutes) || timeLimitMinutes < 5 || timeLimitMinutes > 300) {
      return NextResponse.json({ success: false, error: 'Time limit must be between 5 and 300 minutes' }, { status: 400 });
    }

    const counts: Record<string, number> = {};
    const questionIds: string[] = [];
    const shortages: string[] = [];
    for (const cat of CATEGORIES) {
      const wanted = Math.max(0, Math.floor(Number(body.counts?.[cat.id] ?? 0)) || 0);
      const picked = await pickFromBank(cat.id, wanted, mix);
      counts[cat.id] = picked.length;
      if (picked.length < wanted) shortages.push(`${cat.label}: ${picked.length} available, ${wanted} asked`);
      questionIds.push(...picked);
    }

    if (shortages.length > 0) {
      return NextResponse.json(
        { success: false, error: `Not enough questions in the bank. ${shortages.join('; ')}.` },
        { status: 400 }
      );
    }
    if (questionIds.length === 0) {
      return NextResponse.json({ success: false, error: 'Choose at least one question.' }, { status: 400 });
    }

    const template = await db.testTemplate.create({
      data: {
        name,
        description: body.description || null,
        timeLimitMinutes,
        mysqlTheoryCount: counts.mysql_theory,
        mysqlPracticalCount: counts.mysql_practical,
        excelFormulaCount: counts.excel_formula,
        powerbiCount: counts.powerbi_looker,
        testQuestions: {
          create: questionIds.map((questionId, idx) => ({ questionId, sectionOrder: idx + 1 })),
        },
      },
    });

    return NextResponse.json({ success: true, template });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create test template' },
      { status: 500 }
    );
  }
}
