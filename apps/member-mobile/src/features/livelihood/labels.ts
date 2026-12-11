import type { GuideCategory, GuideReportReason } from '@my-people/api-client';
import type Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

import { colors, identityColors } from '@my-people/design-tokens/mobile';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** M39's categories, in the order FR-LIV-001 lists them; the words are m.livelihood.category_<key>. */
export const GUIDE_CATEGORIES: readonly GuideCategory[] = [
  'assistance_programme',
  'scholarship',
  'job',
  'vocational_training',
  'agriculture',
  'fisheries',
  'enterprise_grant',
  'course',
  'public_service_contact',
];

/** One icon per category, from the app's icon set (one meaning per icon). */
export const CATEGORY_ICONS: Record<GuideCategory, IconName> = {
  assistance_programme: 'gift-outline',
  scholarship: 'ribbon-outline',
  job: 'briefcase-outline',
  vocational_training: 'hammer-outline',
  agriculture: 'leaf-outline',
  fisheries: 'fish-outline',
  enterprise_grant: 'storefront-outline',
  course: 'book-outline',
  public_service_contact: 'call-outline',
};

const GREEN = { background: colors.successBackground, color: colors.success };
const AMBER = { background: identityColors.amberPanel, color: identityColors.amberText };
const BLUE = { background: identityColors.infoPanel, color: identityColors.infoText };
const ROSE = { background: identityColors.dangerPanel, color: colors.primary };

/** M39's tinted tiles: green for work and grants, amber for study, blue for public services, rose for support. */
export const CATEGORY_TILES: Record<GuideCategory, { background: string; color: string }> = {
  assistance_programme: ROSE,
  scholarship: AMBER,
  job: GREEN,
  vocational_training: AMBER,
  agriculture: GREEN,
  fisheries: GREEN,
  enterprise_grant: GREEN,
  course: AMBER,
  public_service_contact: BLUE,
};

const CLOSING_DAYS = 14;

/** An end date within two weeks gets M39's amber "Closing" pill. */
export function closingSoon(expiresOn: string | null | undefined, now: Date = new Date()): boolean {
  if (!expiresOn) return false;
  const left = (new Date(`${expiresOn}T23:59:59+05:30`).getTime() - now.getTime()) / 86_400_000;
  return left >= 0 && left <= CLOSING_DAYS;
}

export const REPORT_REASONS: readonly GuideReportReason[] = ['outdated', 'closed', 'broken_link', 'wrong_details', 'other'];

export const REPORT_NOTE_MAX = 500;

export function isGuideCategory(value: string | undefined): value is GuideCategory {
  return (GUIDE_CATEGORIES as readonly string[]).includes(value ?? '');
}
