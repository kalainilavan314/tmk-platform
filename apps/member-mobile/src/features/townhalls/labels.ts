import type { TownHall, TownHallQuestion } from '@my-people/api-client';
import type { PillTone } from '@/features/identity/parts';

/** A session's state pill (M21, M23). */
export const STATE_PILL: Record<TownHall['state'], PillTone> = {
  draft: 'grey',
  scheduled: 'amber',
  live: 'red',
  ended: 'grey',
  cancelled: 'grey',
};

/** The author's own question while it is not yet approved (M22). */
export const QUESTION_PILL: Record<TownHallQuestion['state'], PillTone> = {
  pending: 'amber',
  approved: 'green',
  rejected: 'red',
  merged: 'grey',
};

/** The API's limits on a question (QuestionIn). */
export const QUESTION_MIN = 5;
export const QUESTION_MAX = 500;

/** "12:05" for an answer given 725 seconds into the session. */
export function minutesSeconds(total: number): string {
  const minutes = Math.floor(total / 60);
  const seconds = Math.floor(total % 60);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/**
 * One outcome recorded after the session (OutcomeIn): words, and a published promise or a case it
 * led to. caseId is set only when this member may open the case (M23).
 */
export type Outcome = {
  textEn: string;
  textTa: string;
  promiseId: string | null;
  caseNumber: string | null;
  caseId: string | null;
};

export function readOutcomes(raw: Record<string, unknown>[]): Outcome[] {
  const text = (value: unknown) => (typeof value === 'string' ? value : '');
  const optional = (value: unknown) => (typeof value === 'string' && value ? value : null);
  return raw
    .map((item) => ({
      textEn: text(item.textEn),
      textTa: text(item.textTa),
      promiseId: optional(item.promiseId),
      caseNumber: optional(item.caseNumber),
      caseId: optional(item.caseId),
    }))
    .filter((item) => item.textEn !== '');
}
