/**
 * Turns the answers of one candidate into the numbers shown on every results screen
 * (results list, candidate report, print report), so they can never disagree.
 */
import { CATEGORIES } from '@/config/categories';

/** Percent a candidate should reach. Drawn as the line on every score bar. */
export const PASS_MARK = 60;

export type Outcome = 'right' | 'half' | 'wrong' | 'blank' | 'to_grade';
export const LEVELS = ['easy', 'medium', 'hard'] as const;

type AnswerLike = {
  questionId: string;
  answer?: string | null;
  autoScore?: string | null;
  manualScore?: string | null;
  needsManualReview?: boolean;
};
type QuestionLike = { id: string; category: string; difficulty: string };

/** Marks earned out of the marks possible */
export interface Tally {
  total: number;
  earned: number;
  toGrade: number;
  percent: number;
}
export interface SectionResult extends Tally {
  id: string;
  label: string;
  short: string;
  levels: Record<string, Tally>;
}
export interface Performance extends Tally {
  /** Percent if every answer still to grade turns out right */
  bestPercent: number;
  counts: Record<Outcome, number>;
  sections: SectionResult[];
  levels: Record<string, Tally>;
}

/** A grade given by a person always wins over the automatic one. */
export function outcomeOf(a: AnswerLike | undefined | null): Outcome {
  if (a?.manualScore === 'pass') return 'right';
  if (a?.manualScore === 'partial') return 'half';
  if (a?.manualScore === 'fail') return a.answer?.trim() ? 'wrong' : 'blank';
  if (!a?.answer?.trim()) return 'blank';
  if (a.autoScore === 'pass') return 'right';
  // No automatic mark means nobody has decided yet, so a person must look at it
  return a.needsManualReview || !a.autoScore ? 'to_grade' : 'wrong';
}

const tally = (): Tally => ({ total: 0, earned: 0, toGrade: 0, percent: 0 });

function add(t: Tally, outcome: Outcome) {
  t.total += 1;
  t.earned += outcome === 'right' ? 1 : outcome === 'half' ? 0.5 : 0;
  t.toGrade += outcome === 'to_grade' ? 1 : 0;
  t.percent = Math.round((t.earned / t.total) * 100);
}

export function getPerformance(questions: QuestionLike[], answers: AnswerLike[]): Performance {
  const byQuestion = new Map(answers.map((a) => [a.questionId, a]));
  const all = tally();
  const counts: Record<Outcome, number> = { right: 0, half: 0, wrong: 0, blank: 0, to_grade: 0 };
  const levels: Record<string, Tally> = {};
  const sections = new Map<string, SectionResult>();

  for (const q of questions) {
    const outcome = outcomeOf(byQuestion.get(q.id));
    const config = CATEGORIES.find((c) => c.id === q.category);
    const section = sections.get(q.category) ?? {
      ...tally(),
      id: q.category,
      label: config?.label ?? q.category,
      short: config?.short ?? q.category,
      levels: {},
    };
    sections.set(q.category, section);
    counts[outcome] += 1;
    for (const t of [all, section, (levels[q.difficulty] ??= tally()), (section.levels[q.difficulty] ??= tally())]) add(t, outcome);
  }

  const order = CATEGORIES.map((c) => c.id);
  return {
    ...all,
    bestPercent: all.total ? Math.round(((all.earned + all.toGrade) / all.total) * 100) : 0,
    counts,
    levels,
    sections: [...sections.values()].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)),
  };
}

export type Verdict = 'Strong' | 'Good' | 'Borderline' | 'Weak';
export const VERDICTS: { name: Verdict; from: number }[] = [
  { name: 'Strong', from: 80 },
  { name: 'Good', from: PASS_MARK },
  { name: 'Borderline', from: 40 },
  { name: 'Weak', from: 0 },
];
export const verdictFor = (percent: number): Verdict => VERDICTS.find((v) => percent >= v.from)!.name;

const names = (list: SectionResult[]) => list.map((s) => `${s.label} (${s.percent}%)`).join(' and ');

/** Two or three plain sentences for the interviewer, made only from the numbers. */
export function describe(p: Performance): string[] {
  const lines: string[] = [];
  const graded = p.sections.filter((s) => s.total > s.toGrade);
  if (p.earned > 0 && graded.length > 1) {
    const top = Math.max(...graded.map((s) => s.percent));
    const low = Math.min(...graded.map((s) => s.percent));
    if (top > low) {
      lines.push(`Best in ${names(graded.filter((s) => s.percent === top).slice(0, 2))}.`);
      lines.push(`Lowest in ${names(graded.filter((s) => s.percent === low).slice(0, 2))}.`);
    } else {
      lines.push(`Same level in every section (${top}%).`);
    }
  }
  if (p.counts.blank > 0) lines.push(`Left ${p.counts.blank} of ${p.total} questions blank.`);
  if (p.toGrade > 0) {
    lines.push(`${p.toGrade} ${p.toGrade === 1 ? 'answer needs' : 'answers need'} your grade. The score can still rise to ${p.bestPercent}%.`);
  }
  return lines;
}

export function minutesTaken(startedAt?: string | Date | null, submittedAt?: string | Date | null): number {
  if (!startedAt || !submittedAt) return 0;
  return Math.max(1, Math.round((new Date(submittedAt).getTime() - new Date(startedAt).getTime()) / 60000));
}

/** 7.5 stays 7.5, 7.0 becomes 7 */
export const marks = (n: number) => String(Math.round(n * 10) / 10);
