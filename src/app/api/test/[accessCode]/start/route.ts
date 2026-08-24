import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ accessCode: string }> }
) {
  try {
    const { accessCode } = await params;
    let body: any = {};
    try {
      body = await request.json();
    } catch {
      // ignore if empty body
    }

    const session = await db.testSession.findUnique({
      where: { accessCode },
      include: {
        testTemplate: {
          include: {
            testQuestions: {
              include: { question: true },
            },
          },
        },
      },
    });

    if (!session) {
      return NextResponse.json({ success: false, error: 'Session not found' }, { status: 404 });
    }

    if (session.status === 'completed') {
      return NextResponse.json(
        { success: false, error: 'This test has already been submitted and completed.' },
        { status: 400 }
      );
    }

    let updatedSession = session;
    const candidateName = (body.candidateName && body.candidateName.trim()) || session.candidateName;

    if (session.status === 'not_started') {
      updatedSession = await db.testSession.update({
        where: { accessCode },
        data: {
          candidateName,
          status: 'in_progress',
          startedAt: new Date(),
        },
        include: {
          testTemplate: {
            include: {
              testQuestions: {
                orderBy: { sectionOrder: 'asc' },
                include: { question: true },
              },
            },
          },
        },
      });

      // Pre-initialize blank responses for each test question
      const questions = session.testTemplate?.testQuestions || [];
      for (const tq of questions) {
        await db.candidateResponse.upsert({
          where: {
            sessionId_questionId: {
              sessionId: session.id,
              questionId: tq.questionId,
            },
          },
          update: {},
          create: {
            sessionId: session.id,
            questionId: tq.questionId,
            answer: '',
          },
        });
      }
    } else if (session.status === 'in_progress') {
      if (candidateName !== session.candidateName) {
        updatedSession = await db.testSession.update({
          where: { accessCode },
          data: { candidateName },
          include: {
            testTemplate: {
              include: {
                testQuestions: {
                  orderBy: { sectionOrder: 'asc' },
                  include: { question: true },
                },
              },
            },
          },
        });
      }
    }

    return NextResponse.json({ success: true, session: updatedSession });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to start test' },
      { status: 500 }
    );
  }
}
