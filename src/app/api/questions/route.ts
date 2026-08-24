import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const difficulty = searchParams.get('difficulty');
    const search = searchParams.get('search');

    const where: any = {};
    if (category && category !== 'all') {
      where.category = category;
    }
    if (difficulty && difficulty !== 'all') {
      where.difficulty = difficulty;
    }
    if (search) {
      where.questionText = { contains: search };
    }

    const questions = await db.question.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, questions });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch questions' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      category,
      questionType,
      difficulty,
      questionText,
      options,
      correctAnswer,
      expectedResultSet,
      expectedStatementType = 'select',
      verificationQuery,
      expectedSchema,
      schemaReference,
      sampleGridData,
      acceptableFormulas,
      explanation,
      orderSensitive,
    } = body;

    if (!category || !questionType || !difficulty || !questionText) {
      return NextResponse.json(
        { success: false, error: 'Category, question type, difficulty, and question text are required' },
        { status: 400 }
      );
    }

    const question = await db.question.create({
      data: {
        category,
        questionType,
        difficulty,
        questionText,
        options: options ? (typeof options === 'string' ? options : JSON.stringify(options)) : null,
        correctAnswer: correctAnswer || null,
        expectedResultSet: expectedResultSet
          ? typeof expectedResultSet === 'string'
            ? expectedResultSet
            : JSON.stringify(expectedResultSet)
          : null,
        expectedStatementType: expectedStatementType || 'select',
        verificationQuery: verificationQuery || null,
        expectedSchema: expectedSchema
          ? typeof expectedSchema === 'string'
            ? expectedSchema
            : JSON.stringify(expectedSchema)
          : null,
        schemaReference: schemaReference || null,
        sampleGridData: sampleGridData
          ? typeof sampleGridData === 'string'
            ? sampleGridData
            : JSON.stringify(sampleGridData)
          : null,
        acceptableFormulas: acceptableFormulas
          ? typeof acceptableFormulas === 'string'
            ? acceptableFormulas
            : JSON.stringify(acceptableFormulas)
          : null,
        explanation: explanation || null,
        orderSensitive: !!orderSensitive,
      },
    });

    return NextResponse.json({ success: true, question });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create question' },
      { status: 500 }
    );
  }
}
