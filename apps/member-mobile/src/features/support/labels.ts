import type { MySupportReferral, MySupportRequest, SupportCategory } from '@my-people/api-client';
import type { Tone } from '@my-people/mobile-ui';

/** The ten categories (FR-AST-002); words are m.support.category_<key>. */
export const SUPPORT_CATEGORIES: readonly SupportCategory[] = [
  'food',
  'low_income',
  'unemployment',
  'education',
  'disability_access',
  'elderly_care',
  'housing',
  'emergency_needs',
  'vocational_training',
  'livelihood',
];

/** A proposal waits for the applicant's answer; the words are m.support.referralState_<state>. */
export const REFERRAL_TONES: Record<MySupportReferral['state'], Tone> = {
  proposed: 'pending',
  consent_declined: 'neutral',
  sent: 'neutral',
  accepted: 'verified',
  completed: 'verified',
  declined: 'neutral',
};

/** The API's limits (SupportRequestIn, AppealIn). */
export const LIMITS = {
  summaryMin: 10,
  summaryMax: 3000,
  nameMin: 2,
  nameMax: 120,
  householdMax: 120,
  appealMin: 10,
  appealMax: 2000,
} as const;

/** A Sri Lankan number with an optional +, 9 to 15 digits and spaces, as the API accepts it. */
export const PHONE = /^\+?[0-9 ]{9,15}$/;

export function isSupportCategory(value: string | undefined): value is SupportCategory {
  return SUPPORT_CATEGORIES.some((category) => category === value);
}

/** M13 and the case list: amber while someone is working on it, green once decided, grey otherwise. */
export const CASE_PILL: Record<MySupportRequest['state'], 'amber' | 'green' | 'grey'> = {
  screening: 'grey',
  assessment: 'amber',
  decided: 'green',
  closed: 'grey',
  withdrawn: 'grey',
};
