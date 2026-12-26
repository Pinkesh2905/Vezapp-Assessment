import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { db } from '@/lib/db';
import { validateQuestion } from '@/lib/validate-question';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin();
  if (denied) return denied;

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
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const { id } = await params;
    const data = await request.json();

    const invalid = validateQuestion(data);
    if (invalid) {
      return NextResponse.json({ success: false, error: invalid }, { status: 400 });
    }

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
        schemaReference: data.schemaReference || null,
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
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const { id } = await params;

    // Deleting a question also deletes every answer given to it, which would change old scores
    const used = await db.candidateResponse.count({ where: { questionId: id } });
    if (used > 0) {
      return NextResponse.json(
        { success: false, error: `This question has answers from ${used} candidate(s), so it cannot be deleted. Edit it instead.` },
        { status: 409 }
      );
    }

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
