import React from 'react';
import { clsx } from 'clsx';
import { LEVELS, PASS_MARK, marks, verdictFor, type Outcome, type SectionResult, type Tally } from '@/lib/performance';

/**
 * Score as a bar. The thin line is the pass mark. The striped part is answers still to grade.
 * Teal reaches the pass mark, amber does not, so colour and line always say the same thing.
 */
export const ScoreBar: React.FC<{ tally: Tally; label: string; size?: 'sm' | 'md' | 'lg' }> = ({ tally, label, size = 'md' }) => {
  const share = (n: number) => `${tally.total ? (n / tally.total) * 100 : 0}%`;
  const text = `${label}: ${marks(tally.earned)} of ${tally.total} (${tally.percent}%)${tally.toGrade ? `, ${tally.toGrade} to grade` : ''}`;
  return (
    <span role="img" aria-label={text} title={text} className={clsx('relative block w-full rounded-full bg-gray-200', { sm: 'h-1.5', md: 'h-2.5', lg: 'h-4' }[size])}>
      <span className="grow-bar flex h-full overflow-hidden rounded-full">
        {tally.earned > 0 && (
          <span className={clsx('block h-full', tally.percent >= PASS_MARK ? 'bg-bar' : 'bg-half-bar')} style={{ width: share(tally.earned) }} />
        )}
        {tally.toGrade > 0 && (
          <span className="block h-full bg-[repeating-linear-gradient(120deg,var(--color-gray-400)_0_2px,transparent_2px_5px)]" style={{ width: share(tally.toGrade) }} />
        )}
      </span>
      <span className="absolute -inset-y-[3px] w-[2px] rounded-full bg-gray-950" style={{ left: `${PASS_MARK}%` }} />
    </span>
  );
};

export const VerdictText: React.FC<{ percent: number; className?: string }> = ({ percent, className }) => (
  <span className={clsx('font-semibold', percent >= PASS_MARK ? 'text-brand' : percent >= 40 ? 'text-half' : 'text-wrong', className)}>{verdictFor(percent)}</span>
);

export const OUTCOMES: Record<Outcome, { label: string; sign: string; box: string }> = {
  right: { label: 'Right', sign: '✓', box: 'bg-correct-tint text-correct' },
  half: { label: 'Half marks', sign: '½', box: 'bg-half-tint text-half' },
  wrong: { label: 'Wrong', sign: '✕', box: 'bg-wrong-tint text-wrong' },
  blank: { label: 'Not answered', sign: '–', box: 'bg-gray-100 text-gray-600' },
  to_grade: { label: 'To grade', sign: '?', box: 'bg-white text-gray-900 ring-2 ring-inset ring-half-bar' },
};

export const OutcomeTag: React.FC<{ outcome: Outcome }> = ({ outcome }) => (
  <span className={clsx('inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap', OUTCOMES[outcome].box)}>
    <span aria-hidden="true">{OUTCOMES[outcome].sign}</span>
    {OUTCOMES[outcome].label}
  </span>
);

const LevelCell: React.FC<{ tally?: Tally }> = ({ tally }) => (
  <td className="w-16 py-2.5 text-right text-sm text-gray-600 max-sm:hidden print:table-cell">
    {tally ? `${marks(tally.earned)} / ${tally.total}` : <span className="text-gray-300">–</span>}
  </td>
);

/** Every section with its bar, and how far the candidate got on easy, medium and hard questions */
export const SectionTable: React.FC<{ sections: SectionResult[]; levels: Record<string, Tally> }> = ({ sections, levels }) => (
  <table className="w-full border-collapse">
    <thead>
      <tr className="border-b border-gray-200 text-left text-xs font-medium text-gray-500">
        <th className="py-2 font-medium">Section</th>
        <th className="w-[34%] py-2 font-medium sm:w-[36%]">
          Score <span className="max-sm:hidden">(line = {PASS_MARK}% pass mark)</span>
        </th>
        <th className="w-20 py-2 text-right font-medium">Marks</th>
        {LEVELS.map((l) => (
          <th key={l} className="w-16 py-2 text-right font-medium capitalize max-sm:hidden print:table-cell">
            {l}
          </th>
        ))}
      </tr>
    </thead>
    <tbody className="divide-y divide-gray-100">
      {sections.map((s) => (
        <tr key={s.id}>
          <th scope="row" className="py-2.5 pr-3 text-left text-sm font-medium text-gray-900">
            {s.label}
          </th>
          <td className="py-2.5">
            <ScoreBar tally={s} label={s.label} />
          </td>
          <td className="py-2.5 text-right text-sm font-semibold text-gray-950">
            {marks(s.earned)} / {s.total}
            {s.toGrade > 0 && <span className="block text-xs font-medium text-half">{s.toGrade} to grade</span>}
          </td>
          {LEVELS.map((l) => (
            <LevelCell key={l} tally={s.levels[l]} />
          ))}
        </tr>
      ))}
    </tbody>
    <tfoot className="max-sm:hidden print:table-footer-group">
      <tr className="border-t border-gray-300">
        <th scope="row" colSpan={3} className="py-2.5 text-left text-sm font-medium text-gray-500">
          All sections
        </th>
        {LEVELS.map((l) => (
          <LevelCell key={l} tally={levels[l]} />
        ))}
      </tr>
    </tfoot>
  </table>
);

/** Explains the bars once per page */
export const ScoreLegend: React.FC<{ className?: string }> = ({ className }) => (
  <ul className={clsx('flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-gray-600', className)}>
    <li className="flex items-center gap-1.5"><span className="h-2.5 w-5 rounded-full bg-bar" />{PASS_MARK}% or more</li>
    <li className="flex items-center gap-1.5"><span className="h-2.5 w-5 rounded-full bg-half-bar" />Below {PASS_MARK}%</li>
    <li className="flex items-center gap-1.5"><span className="h-2.5 w-5 bg-gray-200 bg-[repeating-linear-gradient(120deg,var(--color-gray-400)_0_2px,transparent_2px_5px)]" />Still to grade</li>
    <li className="flex items-center gap-1.5"><span className="h-3.5 w-[2px] rounded-full bg-gray-950" />Pass mark</li>
  </ul>
);
