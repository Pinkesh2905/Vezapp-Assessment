/**
 * Single source of truth for assessment categories (sections).
 * Order here = section order inside a test. Add a new category in this file only.
 */
export type BadgeVariant = 'gray' | 'teal' | 'green' | 'amber' | 'red' | 'blue' | 'purple';

export interface CategoryConfig {
  id: string;
  label: string;
  /** Used in compact score chips */
  short: string;
  /** Heading shown to the candidate during the test */
  sectionTitle: string;
  /** Label used in the printable report */
  reportLabel: string;
  helperText: string;
  badge: BadgeVariant;
  chipClass: string;
  defaultCount: number;
}

export const CATEGORIES: CategoryConfig[] = [
  {
    id: 'mysql_theory',
    label: 'MySQL Theory',
    short: 'SQL Th',
    sectionTitle: 'MySQL Theory & Concepts',
    reportLabel: 'MySQL Theory & Fundamentals',
    helperText: 'MCQ and short theory questions',
    badge: 'blue',
    chipClass: 'bg-blue-50 text-blue-800 border-blue-100',
    defaultCount: 5,
  },
  {
    id: 'mysql_practical',
    label: 'MySQL Practical',
    short: 'SQL Pr',
    sectionTitle: 'MySQL Query Writing (Practical Sandbox)',
    reportLabel: 'MySQL Practical Sandbox (Hands-on)',
    helperText: 'SQL query writing with sandbox execution',
    badge: 'teal',
    chipClass: 'bg-[#E6FAF8] text-[#0F9688] border-teal-100',
    defaultCount: 5,
  },
  {
    id: 'excel_formula',
    label: 'Excel Formula',
    short: 'Excel',
    sectionTitle: 'Excel Formulas & Logic',
    reportLabel: 'Excel Formulas & Logic Modeling',
    helperText: 'Spreadsheet grid & formula validation',
    badge: 'amber',
    chipClass: 'bg-amber-50 text-amber-800 border-amber-100',
    defaultCount: 5,
  },
  {
    id: 'powerbi_looker',
    label: 'Looker Studio / Power BI',
    short: 'Looker',
    sectionTitle: 'Looker Studio & Power BI Dashboards',
    reportLabel: 'Looker Studio & Power BI Dashboards',
    helperText: 'Dashboards, data sources, calculated fields',
    badge: 'purple',
    chipClass: 'bg-purple-50 text-purple-800 border-purple-100',
    defaultCount: 5,
  },
  {
    id: 'logical_thinking',
    label: 'Logical Thinking',
    short: 'Logic',
    sectionTitle: 'Logical Thinking & Problem Solving',
    reportLabel: 'Logical Thinking & Problem Solving',
    helperText: 'Reasoning, data puzzles, process logic',
    badge: 'green',
    chipClass: 'bg-emerald-50 text-emerald-800 border-emerald-100',
    defaultCount: 5,
  },
  {
    id: 'ai_usage',
    label: 'Use of AI',
    short: 'AI',
    sectionTitle: 'Practical Use of AI Tools',
    reportLabel: 'Practical Use of AI Tools',
    helperText: 'Prompting, checking AI output, data safety',
    badge: 'red',
    chipClass: 'bg-rose-50 text-rose-800 border-rose-100',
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
      reportLabel: id,
      helperText: '',
      badge: 'gray',
      chipClass: 'bg-gray-50 text-gray-700 border-gray-200',
      defaultCount: 0,
    }
  );
}
