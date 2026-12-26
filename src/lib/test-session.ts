import { customAlphabet } from 'nanoid';
import { db } from '@/lib/db';
import { scoreSession } from '@/lib/scoring';

/** Extra time for slow networks before the server refuses answers */
const GRACE_MS = 2 * 60 * 1000;

/** Easy to read out and type: capitals and digits only, without 0/O and 1/I/L */
export const newAccessCode = customAlphabet('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 10);

type Timed = {
  id: string;
  status: string;
  startedAt: Date | null;
  testTemplate: { timeLimitMinutes: number } | null;
};

/** Finds the stored access code for what the candidate typed (any letter case). */
export async function resolveAccessCode(code: string): Promise<string | null> {
  const typed = code.trim();
  const found = await db.testSession.findFirst({
    where: { accessCode: { in: [...new Set([typed, typed.toUpperCase()])] } },
    select: { accessCode: true },
  });
  return found?.accessCode ?? null;
}

export async function findSession(code: string) {
  const accessCode = await resolveAccessCode(code);
  if (!accessCode) return null;
  return db.testSession.findUnique({
    where: { accessCode },
    include: { testTemplate: { select: { timeLimitMinutes: true } } },
  });
}

export function remainingMs(s: Timed): number {
  const limit = (s.testTemplate?.timeLimitMinutes ?? 60) * 60 * 1000;
  return s.startedAt ? s.startedAt.getTime() + limit - Date.now() : limit;
}

export const isOverdue = (s: Timed) => s.status === 'in_progress' && remainingMs(s) < -GRACE_MS;

/** Returns an error message when the candidate may not change answers any more. */
export function answerBlockedReason(s: Timed & { isLocked: boolean }): string | null {
  if (s.status === 'completed' || s.isLocked) return 'Assessment is already submitted and locked.';
  if (s.status !== 'in_progress') return 'The assessment has not been started yet.';
  if (isOverdue(s)) return 'Time is over. Your saved answers have been submitted.';
  return null;
}

/** Locks the session, fills in blank rows for unanswered questions and scores everything. Safe to call twice. */
export async function finalizeSession(sessionId: string): Promise<void> {
  const session = await db.testSession.findUnique({
    where: { id: sessionId },
    include: {
      testTemplate: { include: { testQuestions: { select: { questionId: true } } } },
      responses: { select: { questionId: true } },
    },
  });
  if (!session || session.status !== 'in_progress') return;

  const deadline = Date.now() + Math.min(0, remainingMs(session));
  // Only one caller can win this update, so scoring never runs twice
  const claimed = await db.testSession.updateMany({
    where: { id: sessionId, status: 'in_progress' },
    data: { status: 'completed', isLocked: true, submittedAt: new Date(deadline) },
  });
  if (claimed.count === 0) return;

  const answered = new Set(session.responses.map((r) => r.questionId));
  const missing = session.testTemplate.testQuestions.filter((q) => !answered.has(q.questionId));
  if (missing.length > 0) {
    await db.candidateResponse.createMany({
      data: missing.map((q) => ({ sessionId, questionId: q.questionId, answer: '' })),
    });
  }
  await scoreSession(sessionId);
}

/** Submits tests whose time ran out while the candidate's browser was closed. */
export async function finalizeOverdueSessions(): Promise<void> {
  const open = await db.testSession.findMany({
    where: { status: 'in_progress' },
    select: { id: true, status: true, startedAt: true, testTemplate: { select: { timeLimitMinutes: true } } },
  });
  for (const s of open.filter(isOverdue)) {
    try {
      await finalizeSession(s.id);
    } catch (err) {
      console.error('Could not finalize overdue session', s.id, err);
    }
  }
}
