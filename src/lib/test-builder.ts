import { db } from '@/lib/db';

export type DifficultyMix = 'mixed' | 'easy' | 'medium' | 'hard';
type Pick = { id: string; difficulty: string; questionType: string };

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Picks random questions for one category. "mixed" takes easy, medium and hard in turn.
 * Written answers need manual grading, so at most 1 in 4 are used unless there is nothing else.
 */
export function chooseQuestions(pool: Pick[], count: number, mix: DifficultyMix): string[] {
  const usable = mix === 'mixed' ? pool : pool.filter((q) => q.difficulty === mix);
  const maxWritten = Math.max(1, Math.floor(count / 4));
  const levels = ['easy', 'medium', 'hard'];
  const queues = levels.map((d) => shuffle(usable.filter((q) => q.difficulty === d)));
  const chosen: Pick[] = [];
  const skipped: Pick[] = [];
  let written = 0;

  while (chosen.length < count && queues.some((q) => q.length > 0)) {
    for (const queue of queues) {
      if (chosen.length >= count) break;
      let next = queue.shift();
      while (next && next.questionType === 'short_answer' && written >= maxWritten) {
        skipped.push(next);
        next = queue.shift();
      }
      if (!next) continue;
      if (next.questionType === 'short_answer') written++;
      chosen.push(next);
    }
  }
  chosen.push(...skipped.slice(0, count - chosen.length));

  // Easy first, so candidates can settle in
  return chosen.sort((a, b) => levels.indexOf(a.difficulty) - levels.indexOf(b.difficulty)).map((q) => q.id);
}

export async function pickFromBank(category: string, count: number, mix: DifficultyMix): Promise<string[]> {
  if (count <= 0) return [];
  const pool = await db.question.findMany({
    where: { category },
    select: { id: true, difficulty: true, questionType: true },
  });
  return chooseQuestions(pool, count, mix);
}
