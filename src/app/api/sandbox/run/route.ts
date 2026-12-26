import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { executeInEphemeralSandbox } from '@/lib/sandbox';
import { answerBlockedReason, findSession } from '@/lib/test-session';

const MAX_QUERY_ATTEMPTS = 20;

export async function POST(request: Request) {
  try {
    const { accessCode, questionId, sql } = await request.json();

    if (!accessCode || typeof questionId !== 'string' || typeof sql !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Missing accessCode, questionId, or sql query' },
        { status: 400 }
      );
    }

    const session = await findSession(String(accessCode));

    if (!session) {
      return NextResponse.json({ success: false, error: 'Session not found' }, { status: 404 });
    }

    const blocked = answerBlockedReason(session);
    if (blocked) {
      return NextResponse.json({ success: false, error: blocked }, { status: 403 });
    }

    // Fetch question to check verification query if needed
    const testQuestion = await db.testQuestion.findUnique({
      where: { testTemplateId_questionId: { testTemplateId: session.testTemplateId, questionId } },
      include: { question: true },
    });
    const question = testQuestion?.question;
    if (!question || question.category !== 'mysql_practical') {
      return NextResponse.json({ success: false, error: 'Question is not part of this test' }, { status: 400 });
    }

    // Check candidate query attempts rate limit
    const currentResponse = await db.candidateResponse.findUnique({
      where: {
        sessionId_questionId: {
          sessionId: session.id,
          questionId,
        },
      },
    });

    const currentAttempts = currentResponse?.queryAttempts || 0;

    if (currentAttempts >= MAX_QUERY_ATTEMPTS) {
      return NextResponse.json(
        {
          success: false,
          error: `Execution limit reached: You have reached the maximum allowed ${MAX_QUERY_ATTEMPTS} test query executions for this question. You may still type and submit your final answer.`,
          attemptsExceeded: true,
          queryAttempts: currentAttempts,
        },
        { status: 429 }
      );
    }

    // Execute in fresh ephemeral SQLite clone
    const result = await executeInEphemeralSandbox(sql, {
      verificationQuery: question.verificationQuery,
    });

    // Increment attempts and update candidate response answer
    const updatedResponse = await db.candidateResponse.upsert({
      where: {
        sessionId_questionId: {
          sessionId: session.id,
          questionId,
        },
      },
      update: {
        answer: sql,
        queryOutput: JSON.stringify(result),
        queryAttempts: { increment: 1 },
      },
      create: {
        sessionId: session.id,
        questionId,
        answer: sql,
        queryOutput: JSON.stringify(result),
        queryAttempts: 1,
      },
    });

    return NextResponse.json({
      success: true,
      result,
      queryAttempts: updatedResponse.queryAttempts,
      remainingAttempts: Math.max(0, MAX_QUERY_ATTEMPTS - updatedResponse.queryAttempts),
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Sandbox execution failed' },
      { status: 500 }
    );
  }
}
