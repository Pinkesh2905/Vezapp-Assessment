import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const pendingResponses = await db.candidateResponse.findMany({
      where: {
        needsManualReview: true,
        manualScore: null,
      },
      include: {
        question: true,
        session: {
          select: {
            id: true,
            candidateName: true,
            candidateEmail: true,
            roleAppliedFor: true,
            testTemplate: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, pendingResponses });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch grading queue' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const { responseId, manualScore, manualNotes } = await request.json();

    if (!responseId) {
      return NextResponse.json({ success: false, error: 'responseId is required' }, { status: 400 });
    }

    const updated = await db.candidateResponse.update({
      where: { id: responseId },
      data: {
        manualScore: manualScore || null,
        manualNotes: manualNotes !== undefined ? manualNotes : undefined,
        gradedAt: new Date(),
      },
      include: { question: true },
    });

    return NextResponse.json({ success: true, response: updated });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update grade' },
      { status: 500 }
    );
  }
}
