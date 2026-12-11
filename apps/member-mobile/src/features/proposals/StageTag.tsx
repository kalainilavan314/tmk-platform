import type { ProposalStage } from '@my-people/api-client';
import { useTranslation } from 'react-i18next';

import { Pill } from '@/features/identity/parts';

import { STAGE_PILL } from './labels';

/** A proposal's stage as M15's pill, in the same words as My Activity. */
export function StageTag({ stage }: { stage: ProposalStage }) {
  const { t } = useTranslation();
  return <Pill tone={STAGE_PILL[stage]} label={t(`m.profile.activityState_proposal_${stage}`)} />;
}
