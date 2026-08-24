import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const question = await db.question.findUnique({
      where: { id },
    });

    if (!question) {
      return NextResponse.json(
        { success: false, error: 'Question not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, question });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch question' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const data = await request.json();

    const question = await db.question.update({
      where: { id },
      data: {
        category: data.category,
        questionType: data.questionType,
        difficulty: data.difficulty,
        questionText: data.questionText,
        options: data.options ? (typeof data.options === 'string' ? data.options : JSON.stringify(data.options)) : null,
        correctAnswer: data.correctAnswer,
        acceptableFormulas: data.acceptableFormulas ? (typeof data.acceptableFormulas === 'string' ? data.acceptableFormulas : JSON.stringify(data.acceptableFormulas)) : null,
        sampleGridData: data.sampleGridData ? (typeof data.sampleGridData === 'string' ? data.sampleGridData : JSON.stringify(data.sampleGridData)) : null,
        expectedResultSet: data.expectedResultSet ? (typeof data.expectedResultSet === 'string' ? data.expectedResultSet : JSON.stringify(data.expectedResultSet)) : null,
        orderSensitive: !!data.orderSensitive,
        expectedStatementType: data.expectedStatementType || 'select',
        verificationQuery: data.verificationQuery || null,
        expectedSchema: data.expectedSchema ? (typeof data.expectedSchema === 'string' ? data.expectedSchema : JSON.stringify(data.expectedSchema)) : null,
        explanation: data.explanation,
      },
    });

    return NextResponse.json({ success: true, question });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update question' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await db.question.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: 'Question deleted' });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to delete question' },
      { status: 500 }
    );
  }
}
