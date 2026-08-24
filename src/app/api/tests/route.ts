import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const templates = await db.testTemplate.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { testQuestions: true, sessions: true },
        },
      },
    });

    return NextResponse.json({ success: true, templates });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch test templates' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      name,
      description,
      timeLimitMinutes = 60,
      mysqlTheoryCount = 6,
      mysqlPracticalCount = 6,
      excelFormulaCount = 6,
      powerbiCount = 6,
    } = body;

    if (!name) {
      return NextResponse.json(
        { success: false, error: 'Test template name is required' },
        { status: 400 }
      );
    }

    // Fetch questions for each category
    const mysqlTheoryQ = await db.question.findMany({
      where: { category: 'mysql_theory' },
      take: Number(mysqlTheoryCount),
    });

    const mysqlPracticalQ = await db.question.findMany({
      where: { category: 'mysql_practical' },
      take: Number(mysqlPracticalCount),
    });

    const excelFormulaQ = await db.question.findMany({
      where: { category: 'excel_formula' },
      take: Number(excelFormulaCount),
    });

    const powerbiQ = await db.question.findMany({
      where: { category: 'powerbi_looker' },
      take: Number(powerbiCount),
    });

    // Group ordered questions: Section 1 (MySQL Theory) -> Section 2 (MySQL Practical) -> Section 3 (Excel) -> Section 4 (Power BI)
    const allSelectedQuestions = [
      ...mysqlTheoryQ,
      ...mysqlPracticalQ,
      ...excelFormulaQ,
      ...powerbiQ,
    ];

    if (allSelectedQuestions.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No questions available in the question bank for these category choices' },
        { status: 400 }
      );
    }

    const template = await db.testTemplate.create({
      data: {
        name,
        description: description || null,
        timeLimitMinutes: Number(timeLimitMinutes),
        mysqlTheoryCount: Number(mysqlTheoryCount),
        mysqlPracticalCount: Number(mysqlPracticalCount),
        excelFormulaCount: Number(excelFormulaCount),
        powerbiCount: Number(powerbiCount),
        testQuestions: {
          create: allSelectedQuestions.map((q, idx) => ({
            questionId: q.id,
            sectionOrder: idx + 1,
          })),
        },
      },
      include: {
        testQuestions: {
          include: { question: true },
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
