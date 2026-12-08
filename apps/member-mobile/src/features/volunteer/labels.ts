import type { VolunteerOfferState } from '@my-people/api-client';
import { formatDate, formatShortTime, formatSpan, formatWeekdayDayMonth, type Tone } from '@my-people/mobile-ui';

/** The colour of each offer state's pill; the words (m.profile.activityState_volunteer_offer_*) always go with it. */
export const OFFER_TONES: Record<VolunteerOfferState, Tone> = {
  offered: 'pending',
  confirmed: 'verified',
  declined: 'neutral',
  withdrawn: 'neutral',
  cancelled: 'error',
};

/** "12 Nov 2026, 08:00 – 11:00", or both dates in full when it spans days. */
export function whenText(startsAt: string, endsAt: string, language: string): string {
  const sameDay = formatDate(startsAt, language) === formatDate(endsAt, language);
  return sameDay ? `${formatDate(startsAt, language)}, ${formatSpan(startsAt, endsAt, language)}` : formatSpan(startsAt, endsAt, language);
}

/** Figma H11: "Sun 13 Dec · 8 AM – 1 PM", or "Sun 13 Dec 6 PM – Mon 14 Dec 2 AM" across midnight. */
export function briefingWhen(startsAt: string, endsAt: string, language: string): string {
  const startDay = formatWeekdayDayMonth(startsAt, language);
  const endDay = formatWeekdayDayMonth(endsAt, language);
  return startDay === endDay
    ? `${startDay} · ${formatShortTime(startsAt, language)} – ${formatShortTime(endsAt, language)}`
    : `${startDay} ${formatShortTime(startsAt, language)} – ${endDay} ${formatShortTime(endsAt, language)}`;
}

/** Whole hours of the shift, at least one ("5 hours, one shift"). */
export function shiftHours(startsAt: string, endsAt: string): number {
  return Math.max(1, Math.round((new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 3_600_000));
}

/** The limits the API enforces on a message or change request (ContactIn). */
export const CONTACT_MIN = 5;
export const CONTACT_MAX = 1000;
