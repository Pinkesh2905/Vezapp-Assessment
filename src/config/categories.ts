/**
 * Single source of truth for assessment categories (sections).
 * Order here = section order inside a test. Add a new category in this file only.
 */
export interface CategoryConfig {
  id: string;
  label: string;
  /** Column heading in the results table */
  short: string;
  /** Heading shown to the candidate during the test */
  sectionTitle: string;
  helperText: string;
  defaultCount: number;
}

export const CATEGORIES: CategoryConfig[] = [
  {
    id: 'mysql_theory',
    label: 'MySQL Theory',
    short: 'SQL theory',
    sectionTitle: 'MySQL Theory & Concepts',
    helperText: 'MCQ and short theory questions',
    defaultCount: 5,
  },
  {
    id: 'mysql_practical',
    label: 'MySQL Practical',
    short: 'SQL queries',
    sectionTitle: 'MySQL Query Writing',
    helperText: 'Write and run real queries',
    defaultCount: 5,
  },
  {
    id: 'excel_formula',
    label: 'Excel Formula',
    short: 'Excel',
    sectionTitle: 'Excel Formulas & Logic',
    helperText: 'Write formulas for a sample sheet',
    defaultCount: 5,
  },
  {
    id: 'powerbi_looker',
    label: 'Looker Studio / Power BI',
    short: 'Looker',
    sectionTitle: 'Looker Studio & Power BI Dashboards',
    helperText: 'Dashboards, data sources, calculated fields',
    defaultCount: 5,
  },
  {
    id: 'logical_thinking',
    label: 'Logical Thinking',
    short: 'Logic',
    sectionTitle: 'Logical Thinking & Problem Solving',
    helperText: 'Reasoning, data puzzles, process logic',
    defaultCount: 5,
  },
  {
    id: 'ai_usage',
    label: 'Use of AI',
    short: 'AI',
    sectionTitle: 'Practical Use of AI Tools',
    helperText: 'Prompting, checking AI output, data safety',
    defaultCount: 5,
  },
];

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id);

export function getCategory(id: string): CategoryConfig {
  return (
    CATEGORIES.find((c) => c.id === id) || {
      id,
      label: id,
      short: id,
      sectionTitle: 'Assessment',
      helperText: '',
      defaultCount: 0,
    }
  );
}
