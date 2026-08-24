import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ accessCode: string }> }
) {
  try {
    const { accessCode } = await params;
    const session = await db.testSession.findUnique({
      where: { accessCode },
      include: {
        testTemplate: {
          include: {
            testQuestions: {
              orderBy: { sectionOrder: 'asc' },
              include: {
                question: {
                  select: {
                    id: true,
                    category: true,
                    questionType: true,
                    difficulty: true,
                    questionText: true,
                    options: true,
                    sampleGridData: true,
                    expectedStatementType: true,
                    schemaReference: true,
                  },
                },
              },
            },
          },
        },
        responses: true,
      },
    });

    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Invalid access code or session not found.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, session });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to retrieve test session' },
      { status: 500 }
    );
  }
}
