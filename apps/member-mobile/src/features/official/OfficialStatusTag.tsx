import type { OfficialStatement } from '@my-people/api-client';
import { useTranslation } from 'react-i18next';

import { Pill } from '@/features/identity/parts';

/**
 * "Official statement" only on content whose signature verifies (BR-148, FR-AUT-003). A withdrawn
 * statement says so instead, and one whose signature fails is never shown as official.
 */
export function OfficialStatusTag({ state, signed }: { state: OfficialStatement['state']; signed: boolean }) {
  const { t } = useTranslation();
  if (!signed) return <Pill tone="red" label={t('m.official.notVerifiedLabel')} />;
  if (state === 'withdrawn') return <Pill tone="grey" label={t('m.official.withdrawnLabel')} />;
  return <Pill tone="green" tick label={t('m.official.officialLabel')} />;
}
