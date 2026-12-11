import type { PromiseStatus, PromiseTheme } from '@my-people/api-client';
import type { PillTone } from '@/features/identity/parts';

/** The status pill's colour (M18, M19); the words (m.promises.status_<status>) always go with it (FR-PRM-006). */
export const STATUS_PILL: Record<PromiseStatus, PillTone> = {
  not_started: 'grey',
  in_progress: 'amber',
  completed: 'green',
  delayed: 'red',
  blocked: 'red',
  withdrawn: 'grey',
};

export const PROMISE_STATUSES: readonly PromiseStatus[] = [
  'not_started',
  'in_progress',
  'completed',
  'delayed',
  'blocked',
  'withdrawn',
];

export const PROMISE_THEMES: readonly PromiseTheme[] = [
  'roads_transport',
  'drinking_water',
  'health',
  'education',
  'employment',
  'agriculture',
  'fisheries',
  'housing',
  'environment',
  'governance',
  'other',
];

/** The API's limits on feedback (PromiseFeedbackIn). */
export const FEEDBACK_MIN = 5;
export const FEEDBACK_MAX = 1000;
