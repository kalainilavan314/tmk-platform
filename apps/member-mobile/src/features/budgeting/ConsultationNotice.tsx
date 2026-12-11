import { useTranslation } from 'react-i18next';

import { Panel } from '@/features/identity/parts';

/**
 * FR-PBG-009, BR-123: every cycle is labelled a party or community consultation, never a public
 * election or a government budget decision, and the label is visible before voting.
 */
export function ConsultationNotice() {
  const { t } = useTranslation();
  return <Panel tone="info">{`${t('m.budgeting.consultationTitle')}\n${t('m.budgeting.consultationBody')}`}</Panel>;
}
