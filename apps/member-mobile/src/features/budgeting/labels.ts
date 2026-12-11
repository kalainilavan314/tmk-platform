import type { BudgetCyclePhase } from '@my-people/api-client';
import type { PillTone } from '@/features/identity/parts';

/** The phase pill's colour; the words are m.budgeting.phase_<phase>. */
export const PHASE_PILL: Record<BudgetCyclePhase, PillTone> = {
  upcoming: 'amber',
  voting: 'green',
  counting: 'amber',
  results: 'blue',
  cancelled: 'grey',
};

/** The receipt code as the API writes it: four groups of four letters and digits. */
export const RECEIPT_PATTERN = /^[A-Z2-7]{4}(-[A-Z2-7]{4}){3}$/;

/** Turnout as a whole percentage, or null before the eligible count is known (KPI-33). */
export function turnoutPercent(ballots: number, eligible: number | null | undefined): number | null {
  if (!eligible || eligible <= 0) return null;
  return Math.round((ballots / eligible) * 100);
}
